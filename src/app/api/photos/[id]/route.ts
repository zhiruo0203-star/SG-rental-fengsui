import { rejectCrossSite, requireViewer } from "@/lib/auth";
import { deletePhoto, getPhotoBytes } from "@/lib/properties";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/svg+xml"]);

function safeSvg(bytes: Buffer): boolean {
  const text = bytes.toString("utf8").slice(0, 2000).toLowerCase();
  return text.includes("<svg") && !text.includes("<script") && !/\son[a-z]+\s*=/.test(text);
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response("Not found", { status: 404 });
  const photo = await getPhotoBytes(viewer, id);
  if (!photo || !ALLOWED.has(photo.mime)) return new Response("Not found", { status: 404 });
  const bytes = Buffer.isBuffer(photo.bytes) ? photo.bytes : Buffer.from(photo.bytes);
  if (photo.mime === "image/svg+xml" && !safeSvg(bytes)) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": photo.mime,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline",
    },
  });
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "图片不存在。" }, { status: 404 });
  const ok = await deletePhoto(viewer, id);
  if (!ok) return Response.json({ error: "图片不存在。" }, { status: 404 });
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
