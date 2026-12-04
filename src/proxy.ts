import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === "/entrar";
  const signedIn = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!signedIn && !isLogin) return NextResponse.redirect(new URL("/entrar", request.url));
  if (signedIn && isLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon.svg|apple-icon.png).*)"],
};
