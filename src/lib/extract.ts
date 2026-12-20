import { findMrt } from "./mrt";
import { extractWhatsAppUrl, normalizeAgentContact, normalizeSgPhone, parseWhatsAppUrl } from "./phone";

export type ExtractedListing = {
  name: string | null;
  unitNumber: string | null;
  monthlyRent: number | null;
  sizeSqft: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  district: string | null;
  nearestMrt: string | null;
  walkMinutes: number | null;
  propertyType: string | null;
  furnishing: string | null;
  agentName: string | null;
  agentPhone: string | null;
  listingUrl: string | null;
  coverImage: string | null;
  floorPlanImage: string | null;
  viewingNotes: string | null;
  description: string | null;
  links: string[];
};

const URL_RE = /https?:\/\/[^\s<>"']+/gi;

export function extractLinks(text: string): string[] {
  const found = text.match(URL_RE) ?? [];
  return [...new Set(found.map((url) => url.replace(/[),.;]+$/, "")))].slice(0, 8);
}

export function isListingHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const allowed = [
    "propertyguru.com.sg",
    "www.propertyguru.com.sg",
    "99.co",
    "www.99.co",
    "edgeprop.sg",
    "www.edgeprop.sg",
    "srx.com.sg",
    "www.srx.com.sg",
  ];
  return allowed.includes(host);
}

export function extractListingUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const direct = safeListingUrl(raw);
  if (direct) return direct;
  for (const link of extractLinks(raw)) {
    const safe = safeListingUrl(link);
    if (safe) return safe;
  }
  return null;
}

export function safeListingUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    if (url.port && url.port !== "80" && url.port !== "443") return null;
    if (!isListingHost(url.hostname)) return null;
    url.protocol = "https:";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function firstNumber(match: RegExpMatchArray | null): number | null {
  if (!match) return null;
  const n = Number(String(match[1]).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function formatUnitHash(floor: string, unit: string): string {
  const floorPart = floor.replace(/\D/g, "").padStart(2, "0");
  const digits = unit.replace(/[A-Za-z]+$/g, "");
  const suffix = unit.slice(digits.length).toUpperCase();
  return `#${floorPart}-${digits.padStart(2, "0")}${suffix}`;
}

export function extractUnitNumber(text: string): string | null {
  const hashMatch = text.match(/#\s*(\d{1,2})\s*[-–—]\s*(\d{1,3}[A-Za-z]?)/);
  const unit = hashMatch ? formatUnitHash(hashMatch[1], hashMatch[2]) : null;

  const blockMatch =
    text.match(/\b(?:blk|block)\.?\s*([A-Za-z]?\d{1,4}[A-Za-z]?)\b/i) ??
    text.match(/(\d{1,4}[A-Za-z]?)\s*栋/);
  const block = blockMatch ? `Blk ${blockMatch[1].toUpperCase()}` : null;

  const towerMatch = text.match(/\bTower\s+([A-Za-z0-9]{1,4})\b/i);
  const tower = towerMatch ? `Tower ${towerMatch[1].toUpperCase()}` : null;

  const parts = [block ?? tower, unit].filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}

export function extractFromText(text: string): ExtractedListing {
  const links = extractLinks(text);
  const listingUrl = links.map((link) => safeListingUrl(link)).find(Boolean) ?? null;

  const rent =
    firstNumber(text.match(/(?:S\$|SGD|\$)\s*([0-9][0-9,]{2,6})(?:\s*(?:\/\s*月|per month|\/mo|pm))?/i)) ??
    firstNumber(text.match(/(?:租金|月租|asking)\s*[:：]?\s*(?:S\$|SGD|\$)?\s*([0-9][0-9,]{2,6})/i)) ??
    firstNumber(text.match(/([0-9][0-9,]{3,6})\s*(?:新币|新元|坡币)/));

  const sqft =
    firstNumber(text.match(/([0-9][0-9,]{2,5})\s*(?:sq\.?\s*ft|sqft|平方尺|尺)/i)) ??
    (() => {
      const sqm = firstNumber(text.match(/([0-9]{2,4}(?:\.\d+)?)\s*(?:sqm|sq\.?\s*m|平方米|平米)/i));
      return sqm ? Math.round(sqm * 10.7639) : null;
    })();

  const bedrooms =
    firstNumber(text.match(/(\d+(?:\.\d+)?)\s*(?:bed(?:room)?s?|BR|房|卧室)/i)) ??
    ( /studio|单间|开放式/i.test(text) ? 0 : null);

  const bathrooms = firstNumber(text.match(/(\d+(?:\.\d+)?)\s*(?:bath(?:room)?s?|卫|浴室|卫生间)/i));

  const districtMatch = text.match(/\bD\s*0?([1-9]|1[0-9]|2[0-8])\b/i) ?? text.match(/district\s*0?([1-9]|1[0-9]|2[0-8])/i);
  const district = districtMatch ? `D${String(districtMatch[1]).padStart(2, "0")}` : null;

  const walkMinutes =
    firstNumber(text.match(/(\d{1,2})\s*(?:min(?:ute)?s?|分钟)\s*(?:walk|步行|走路)?/i)) ??
    firstNumber(text.match(/(?:walk|步行|走路)\s*(\d{1,2})\s*(?:min|分钟)/i));

  let propertyType: string | null = null;
  if (/\bHDB\b|组屋/i.test(text)) propertyType = "HDB";
  else if (/serviced\s*apt|服务式/i.test(text)) propertyType = "Serviced Apt";
  else if (/landed|有地|排屋|terrace|semi-?d|bungalow/i.test(text)) propertyType = "Landed";
  else if (/condo|公寓|共管/i.test(text)) propertyType = "Condo";

  let furnishing: string | null = null;
  if (/fully\s*furnish|全配|家具齐全/i.test(text)) furnishing = "全配";
  else if (/partial(?:ly)?\s*furnish|半配/i.test(text)) furnishing = "半配";
  else if (/unfurnish|bare|空房|无家具/i.test(text)) furnishing = "空房";

  const waUrl = extractWhatsAppUrl(text);
  const waPhone = waUrl ? parseWhatsAppUrl(waUrl)?.phone : null;
  const phoneMatch = text.match(/(?:\+?65[\s-]*)?([689]\d{3}[\s-]?\d{4})/);
  const agentPhone = normalizeAgentContact(waPhone) ?? (phoneMatch ? normalizeSgPhone(phoneMatch[0]) : null);
  const agentNameMatch = text.match(/(?:agent|中介|listed by|listing agent|contact person|联络人)\s*[:：\-]?\s*([A-Za-z\u4e00-\u9fff][A-Za-z\u4e00-\u9fff .'-]{1,40})/i);
  const agentName = agentNameMatch?.[1]
    ?.replace(/\s+https?:?.*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60) || null;

  const viewingMatch = text.match(/((?:viewing|看房|约看|appointment)[^.\n]{0,40}|\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b[^.\n]{0,24}\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
  const viewingLine = viewingMatch?.[0]?.trim() ?? null;

  const named = text.match(/\b((?:The\s+)?[A-Z][A-Za-z0-9'’.-]*(?:\s+(?:@\s+)?[A-Z][A-Za-z0-9'’.-]*){0,6}\s+(?:Residences?|Condo|Suites|Apartments?|Court|Park|Lodge|Mansion|Tower|GreenRidges))\b/);
  const nameLine = named?.[1]?.trim() ?? text
    .split(/\n/)
    .map((line) => line.replace(/^\[[^\]]+\]\s*/, "").replace(/^[^:]{1,40}:\s*/, "").replace(/^(hi|hello|你好)[,，\s]*/i, "").trim())
    .find((line) => line.length >= 4 && line.length <= 80 && !/^https?:/i.test(line));

  return {
    name: nameLine ?? null,
    unitNumber: extractUnitNumber(text),
    monthlyRent: rent && rent >= 500 && rent <= 50000 ? rent : null,
    sizeSqft: sqft && sqft >= 150 && sqft <= 20000 ? sqft : null,
    bedrooms: bedrooms !== null && bedrooms >= 0 && bedrooms <= 10 ? bedrooms : null,
    bathrooms: bathrooms !== null && bathrooms >= 0 && bathrooms <= 10 ? bathrooms : null,
    district,
    nearestMrt: findMrt(text),
    walkMinutes: walkMinutes !== null && walkMinutes <= 60 ? walkMinutes : null,
    propertyType,
    furnishing,
    agentName,
    agentPhone,
    listingUrl,
    coverImage: null,
    floorPlanImage: null,
    viewingNotes: viewingLine ?? null,
    description: text.trim().slice(0, 4000) || null,
    links,
  };
}
