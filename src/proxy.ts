import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isAdminHost, isNoIndexHost, isStorefrontHost } from "@/lib/routing/hosts";

function withNoIndex(response: NextResponse): NextResponse {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export function proxy(request: NextRequest) {
  const rawHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host;
  const { pathname } = request.nextUrl;

  if (isAdminHost(rawHost)) {
    if (pathname.startsWith("/api/admin/") || pathname === "/api/health") {
      return withNoIndex(NextResponse.next());
    }

    if (pathname === "/") {
      return withNoIndex(NextResponse.rewrite(new URL("/admin", request.url)));
    }

    if (pathname === "/login") {
      return withNoIndex(NextResponse.rewrite(new URL("/admin/login", request.url)));
    }

    if (pathname === "/admin") {
      return NextResponse.redirect(new URL("/", request.url), 307);
    }

    if (pathname === "/admin/login") {
      return NextResponse.redirect(new URL("/login", request.url), 307);
    }

    return withNoIndex(new NextResponse("Not Found", { status: 404 }));
  }

  if (isStorefrontHost(rawHost)) {
    if (
      pathname === "/admin" ||
      pathname.startsWith("/admin/") ||
      pathname === "/api/admin" ||
      pathname.startsWith("/api/admin/")
    ) {
      return withNoIndex(new NextResponse("Not Found", { status: 404 }));
    }

    const response = NextResponse.next();
    return isNoIndexHost(rawHost) ? withNoIndex(response) : response;
  }

  // Localhost and *.vercel.app preview URLs keep path-based routing
  const response = NextResponse.next();
  return isNoIndexHost(rawHost) ? withNoIndex(response) : response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_vercel|images/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
