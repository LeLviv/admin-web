import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/server-auth";

export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  if (pathname.startsWith("/uploads/")) {
    const backendUrl = (process.env.BACKEND_URL || "http://127.0.0.1:8080").replace(/\/+$/, "");
    return NextResponse.rewrite(new URL(`${pathname}${search}`, backendUrl));
  }

  const hasToken = request.cookies.has(AUTH_COOKIE_NAME);

  if (pathname.startsWith("/dashboard") && !hasToken) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/login" && hasToken && !searchParams.has("expired")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/uploads/:path*"],
};