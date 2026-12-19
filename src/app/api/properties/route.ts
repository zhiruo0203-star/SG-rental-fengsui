import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { countProperties, createProperty } from "@/lib/properties";
import { ensureSamples } from "@/lib/seed";
import type { PropertyInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const properties = await ensureSamples(viewer);
  return json({ properties });
}

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if ((await countProperties(viewer)) >= 80) {
    return json({ error: "房源数量已达上限。" }, 400);
  }
  const body = (await request.json().catch(() => null)) as PropertyInput | null;
  if (!body) return json({ error: "提交内容无效。" }, 400);
  try {
    const property = await createProperty(viewer, body, false);
    return json({ property }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "保存失败。" }, 400);
  }
}
