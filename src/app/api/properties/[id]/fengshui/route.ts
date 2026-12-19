import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { getFengShui, saveFengShui } from "@/lib/fengshui-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "房源不存在。" }, 404);
  const record = await getFengShui(viewer, id);
  if (!record) return json({ error: "房源不存在。" }, 404);
  return json({ fengshui: record });
}

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "房源不存在。" }, 404);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "提交内容无效。" }, 400);
  const record = await saveFengShui(viewer, id, {
    northDeg: typeof body.northDeg === "number" ? body.northDeg : Number(body.northDeg),
    sitting: typeof body.sitting === "string" ? body.sitting : null,
    floorplanPhotoId: body.floorplanPhotoId == null ? null : Number(body.floorplanPhotoId),
    pins: body.pins,
    checklist: body.checklist,
    birthYear: body.birthYear == null || body.birthYear === "" ? null : Number(body.birthYear),
    gender: typeof body.gender === "string" ? body.gender : null,
  });
  if (!record) return json({ error: "房源不存在。" }, 404);
  return json({ fengshui: record });
}
