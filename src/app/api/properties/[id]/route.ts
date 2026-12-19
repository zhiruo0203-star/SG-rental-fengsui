import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { attachRemoteCover, deleteProperty, getProperty, updateProperty } from "@/lib/properties";
import type { PropertyInput } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseId(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = parseId((await ctx.params).id);
  if (!id) return json({ error: "房源不存在。" }, 404);
  const property = await getProperty(viewer, id);
  if (!property) return json({ error: "房源不存在。" }, 404);
  return json({ property });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = parseId((await ctx.params).id);
  if (!id) return json({ error: "房源不存在。" }, 404);
  const body = (await request.json().catch(() => null)) as PropertyInput | null;
  if (!body) return json({ error: "提交内容无效。" }, 400);
  try {
    const property = await updateProperty(viewer, id, body);
    if (!property) return json({ error: "房源不存在。" }, 404);
    if (body.coverImageUrl) await attachRemoteCover(viewer, property.id, property.coverImageUrl);
    return json({ property: (await getProperty(viewer, property.id)) ?? property });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "保存失败。" }, 400);
  }
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = parseId((await ctx.params).id);
  if (!id) return json({ error: "房源不存在。" }, 404);
  const ok = await deleteProperty(viewer, id);
  if (!ok) return json({ error: "房源不存在。" }, 404);
  return json({ ok: true });
}
