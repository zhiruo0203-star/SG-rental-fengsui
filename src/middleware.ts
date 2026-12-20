import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const GUEST_COOKIE = "sg_guest";
const GUEST_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function middleware(request: NextRequest) {
  const current = request.cookies.get(GUEST_COOKIE)?.value ?? "";
  const guestId = GUEST_RE.test(current) ? current : crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  if (guestId !== current) {
    const cookie = requestHeaders.get("cookie");
    requestHeaders.set("cookie", cookie ? `${cookie}; ${GUEST_COOKIE}=${guestId}` : `${GUEST_COOKIE}=${guestId}`);
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (guestId !== current) {
    response.cookies.set(GUEST_COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
