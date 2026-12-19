import { NextResponse, type NextRequest } from "next/server";

/** All that a phone may open. The rest, prizes and answers included, stays on the host's computer. */
const FOR_PHONES = /^\/(buzzer$|api\/blindtest\/player$|_next\/)/;

export function proxy(request: NextRequest): NextResponse {
  const host = request.headers.get("host") ?? "";
  if (/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return NextResponse.next();
  const { pathname, searchParams } = request.nextUrl;
  if (FOR_PHONES.test(pathname)) return NextResponse.next();
  if (pathname === "/api/blindtest/events" && searchParams.has("player")) return NextResponse.next();
  if (pathname.startsWith("/api/")) return new NextResponse(null, { status: 403 });
  return NextResponse.redirect(new URL("/buzzer", `http://${host}`));
}
