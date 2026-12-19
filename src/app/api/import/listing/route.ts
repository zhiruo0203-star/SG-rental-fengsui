import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { extractFromText, extractListingUrl } from "@/lib/extract";
import { fetchListing } from "@/lib/listing-fetch";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { url?: string; text?: string } | null;
  if (!body) return json({ error: "请提供链接或房源文字。" }, 400);

  if (body.text && body.text.trim()) {
    const extracted = extractFromText(body.text.slice(0, 20000));
    return json({ ok: true, source: "text", extracted });
  }

  if (!body.url?.trim()) return json({ error: "请粘贴房源链接。" }, 400);
  const listingUrl = extractListingUrl(body.url);
  if (!listingUrl) {
    return json({
      ok: false,
      blocked: false,
      hint: "没有找到 PropertyGuru、99.co、EdgeProp 或 SRX 的 https 房源链接。可以把整段分享文字贴进来，系统会自动抽出链接。",
      sourceUrl: null,
      extracted: extractFromText(body.url),
    });
  }
  const result = await fetchListing(listingUrl);
  if (!result.ok) {
    return json({
      ok: false,
      blocked: result.blocked,
      hint: result.hint,
      sourceUrl: result.sourceUrl,
      extracted: extractFromText(body.url),
    });
  }
  return json({ ok: true, source: "listing", listing: result });
}
