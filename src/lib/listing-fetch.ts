import { load } from "cheerio";
import { extractFromText, extractListingUrl, safeListingUrl } from "./extract";
import { extractWhatsAppUrl, normalizeAgentContact, normalizeSgPhone, parseWhatsAppUrl } from "./phone";

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 8000;

export type ListingFetchResult =
  | {
      ok: true;
      sourceUrl: string;
      title: string | null;
      monthlyRent: number | null;
      bedrooms: number | null;
      bathrooms: number | null;
      sizeSqft: number | null;
      district: string | null;
      nearestMrt: string | null;
      coverImage: string | null;
      floorPlanImage: string | null;
      description: string | null;
      propertyType: string | null;
      furnishing: string | null;
      unitNumber: string | null;
      agentName: string | null;
      agentPhone: string | null;
    }
  | {
      ok: false;
      blocked: boolean;
      hint: string;
      sourceUrl: string | null;
    };

function isPrivateIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  const m = ip.match(/^172\.(\d+)\./);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  return false;
}

async function assertPublicHost(hostname: string) {
  const dns = await import("node:dns/promises");
  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0 || records.some((r) => isPrivateIp(r.address))) {
    throw new Error("blocked-host");
  }
}

function meta($: ReturnType<typeof load>, names: string[]): string | null {
  for (const name of names) {
    const value =
      $(`meta[property="${name}"]`).attr("content") ||
      $(`meta[name="${name}"]`).attr("content") ||
      null;
    if (value?.trim()) return value.trim();
  }
  return null;
}

function walkJson(value: unknown, visit: (node: Record<string, unknown>) => void) {
  if (!value) return;
  if (Array.isArray(value)) {
    for (const item of value) walkJson(item, visit);
    return;
  }
  if (typeof value !== "object") return;
  const node = value as Record<string, unknown>;
  visit(node);
  for (const child of Object.values(node)) walkJson(child, visit);
}

function extractAgentFromPage($: ReturnType<typeof load>, html: string): { agentName: string | null; agentPhone: string | null } {
  let agentName: string | null = null;
  let agentPhone: string | null = null;

  const waHrefs = [
    ...$("a[href*='wa.me'], a[href*='whatsapp.com']")
      .map((_, el) => $(el).attr("href") || "")
      .get(),
    extractWhatsAppUrl(html) ?? "",
  ].filter(Boolean);
  for (const href of waHrefs) {
    const parsed = parseWhatsAppUrl(href.startsWith("http") ? href : `https://${href.replace(/^\/\//, "")}`);
    const phone = normalizeAgentContact(parsed?.phone ?? href);
    if (phone) {
      agentPhone = phone;
      break;
    }
  }

  if (!agentPhone) {
    const tel = $("a[href^='tel:']").first().attr("href") || "";
    agentPhone = normalizeSgPhone(tel);
  }

  for (const block of html.matchAll(/<script[^>]*type=["']application\/ld\json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walkJson(JSON.parse(block[1]), (node) => {
        const type = String(node["@type"] ?? "");
        const looksLikeAgent = /RealEstateAgent|Person|Organization|LocalBusiness/i.test(type);
        if (!agentName && looksLikeAgent && typeof node.name === "string" && node.name.trim()) {
          agentName = node.name.trim().slice(0, 60);
        }
        if (!agentPhone && typeof node.telephone === "string") {
          agentPhone = normalizeAgentContact(node.telephone);
        }
        if (!agentPhone && typeof node.sameAs === "string") {
          agentPhone = normalizeAgentContact(node.sameAs);
        }
      });
    } catch {
      // Ignore malformed JSON-LD blocks and keep scanning the page.
    }
  }

  if (!agentName) {
    const labeled =
      $("[class*='agent'] [class*='name'], [data-testid*='agent'] , .agent-name, .listing-agent").first().text().trim() ||
      "";
    if (labeled && labeled.length <= 60) agentName = labeled;
  }

  return { agentName, agentPhone };
}

function jsonLdBits(html: string): string {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  return blocks
    .map((m) => m[1])
    .join("\n")
    .slice(0, 20000);
}

function extractFloorPlan($: ReturnType<typeof load>, html: string, base: string): string | null {
  const candidates = [
    ...$("img")
      .map((_, el) => $(el).attr("src") || $(el).attr("data-src") || "")
      .get(),
    ...[...html.matchAll(/https:\/\/[^"'\\\s]+UFLOO\.[^"'\\\s]+/gi)].map((match) => match[0]),
  ];
  for (const candidate of candidates) {
    if (!/UFLOO|floor.?plan|floorplan/i.test(candidate)) continue;
    const safe = safeCover(candidate, base);
    if (safe) return safe;
  }
  return null;
}

function safeCover(url: string | null, base: string): string | null {
  if (!url) return null;
  try {
    const resolved = new URL(url, base);
    if (resolved.protocol !== "https:") return null;
    const host = resolved.hostname.toLowerCase();
    const ok =
      host.endsWith(".pgimgs.com") ||
      host.endsWith(".propertyguru.com.sg") ||
      host.endsWith(".99.co") ||
      host.endsWith(".edgeprop.sg") ||
      host.endsWith(".srx.com.sg") ||
      host === "propertyguru.com.sg" ||
      host === "99.co" ||
      host === "edgeprop.sg" ||
      host === "srx.com.sg";
    return ok ? resolved.toString() : null;
  } catch {
    return null;
  }
}

async function fetchAllowlisted(startUrl: string): Promise<{ url: string; html: string; status: number }> {
  let current = startUrl;
  for (let hop = 0; hop < 4; hop++) {
    const safe = safeListingUrl(current);
    if (!safe) throw new Error("host-not-allowed");
    const parsed = new URL(safe);
    await assertPublicHost(parsed.hostname);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(safe, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en-SG,en;q=0.9,zh-CN;q=0.8",
        },
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) throw new Error("bad-redirect");
        current = new URL(location, safe).toString();
        continue;
      }
      const buf = Buffer.from(await response.arrayBuffer());
      if (buf.byteLength > MAX_BYTES) throw new Error("too-large");
      return { url: safe, html: buf.toString("utf8"), status: response.status };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("too-many-redirects");
}

export async function fetchListing(rawUrl: string): Promise<ListingFetchResult> {
  const sourceUrl = extractListingUrl(rawUrl);
  if (!sourceUrl) {
    return {
      ok: false,
      blocked: false,
      hint: "请粘贴 PropertyGuru、99.co、EdgeProp 或 SRX 的 https 房源链接。",
      sourceUrl: null,
    };
  }

  try {
    const page = await fetchAllowlisted(sourceUrl);
    if (page.status === 403 || page.status === 429 || page.status === 503 || /cf-browser-verification|just a moment|attention required|captcha/i.test(page.html)) {
      return {
        ok: false,
        blocked: true,
        hint: "这个房源网站拦住了自动读取。请把页面上的标题、租金和介绍复制下来，贴到下方文本框，或直接手工填写。",
        sourceUrl,
      };
    }
    if (page.status >= 400) {
      return {
        ok: false,
        blocked: true,
        hint: "暂时读不到这个链接的内容。可以把房源文字贴进来，或直接填写字段，不会卡住。",
        sourceUrl,
      };
    }

    const $ = load(page.html);
    const title = meta($, ["og:title", "twitter:title"]) || $("title").first().text().trim() || null;
    const description =
      meta($, ["og:description", "description", "twitter:description"]) || null;
    const coverImage = safeCover(meta($, ["og:image", "twitter:image"]), page.url);
    const floorPlanImage = extractFloorPlan($, page.html, page.url);
    const blob = [title, description, jsonLdBits(page.html), $("body").text().slice(0, 8000)].filter(Boolean).join("\n");
    const extracted = extractFromText(blob);
    const agent = extractAgentFromPage($, page.html);

    return {
      ok: true,
      sourceUrl: page.url,
      title: title?.slice(0, 160) ?? extracted.name,
      monthlyRent: extracted.monthlyRent,
      bedrooms: extracted.bedrooms,
      bathrooms: extracted.bathrooms,
      sizeSqft: extracted.sizeSqft,
      district: extracted.district,
      nearestMrt: extracted.nearestMrt,
      coverImage,
      floorPlanImage,
      description: (description || extracted.description)?.slice(0, 2000) ?? null,
      propertyType: extracted.propertyType,
      furnishing: extracted.furnishing,
      unitNumber: extracted.unitNumber,
      agentName: agent.agentName ?? extracted.agentName,
      agentPhone: agent.agentPhone ?? extracted.agentPhone,
    };
  } catch {
    return {
      ok: false,
      blocked: true,
      hint: "自动读取没有成功，常见原因是网站防护或网络限制。请粘贴房源文字，或直接改下面的字段后保存。",
      sourceUrl,
    };
  }
}
