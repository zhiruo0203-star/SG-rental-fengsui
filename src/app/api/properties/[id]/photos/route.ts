import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { safeFilename, sniffImage } from "@/lib/images";
import { getProperty, insertPhoto } from "@/lib/properties";

export const dynamic = "force-dynamic";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "房源不存在。" }, 404);
  const property = await getProperty(viewer, id);
  if (!property) return json({ error: "房源不存在。" }, 404);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kindRaw = String(form?.get("kind") || "photo");
  const kind = kindRaw === "floorplan" || kindRaw === "cover" ? kindRaw : "photo";
  if (!(file instanceof File)) return json({ error: "请选择图片。" }, 400);
  if (file.size > 4_000_000) return json({ error: "图片请小于 4MB。" }, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);
  if (!sniffed) return json({ error: "只接受 PNG、JPG 或 WebP 图片。" }, 400);
  try {
    const photo = await insertPhoto(viewer, id, kind, sniffed.mime, safeFilename(file.name), bytes);
    return json({ photo }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "上传失败。" }, 400);
  }
}
