import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { clearSamples, restoreSamples } from "@/lib/seed";
import { listProperties } from "@/lib/properties";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json().catch(() => null)) as { action?: string } | null;
  if (body?.action === "restore") await restoreSamples(viewer);
  else await clearSamples(viewer);
  const properties = await listProperties(viewer);
  return json({ properties });
}
