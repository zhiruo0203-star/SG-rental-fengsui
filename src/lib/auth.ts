import { getIdentity } from "../../cursor/identity.js";

export const GUEST_COOKIE = "sg_guest";
const GUEST_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  stage: "production" | "preview";
  kind: string;
  simulated: boolean;
};

function cookieValue(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function guestViewer(request: Request): Viewer | null {
  const id = cookieValue(request, GUEST_COOKIE);
  if (!id || !GUEST_RE.test(id)) return null;
  return {
    sub: `guest:${id}`,
    name: "访客",
    email: "",
    stage: "production",
    kind: "guest",
    simulated: false,
  };
}

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await getIdentity(request);
  if (identity.verified) {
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
  // Public apps open without Grok Bot sign-in, so the host does not inject an identity header.
  // Keep each browser's listings apart with an httpOnly guest cookie instead of rejecting the request.
  if (identity.reason === "missing_header") {
    const guest = guestViewer(request);
    if (guest) return guest;
  }
  return Response.json(
    { error: "unauthorized", reason: identity.reason },
    { status: 401, headers: { "cache-control": "private, no-store" } },
  );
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
