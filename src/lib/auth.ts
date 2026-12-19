import { requireIdentity } from "../../cursor/identity.js";

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  stage: "production" | "preview";
  kind: string;
  simulated: boolean;
};

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const stage = identity.stage === "preview" ? "preview" : "production";
  return {
    sub: String(identity.sub),
    name: String(identity.name ?? ""),
    email: String(identity.email ?? ""),
    stage,
    kind: String(identity.kind ?? "person"),
    simulated: Boolean(identity.simulated),
  };
}

export function rejectCrossSite(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return Response.json({ error: "请求来源无效" }, { status: 403 });
  }
  return null;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
