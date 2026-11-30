// proxy.ts
// Route protection proxy

import { NextRequest, NextResponse } from "next/server";

// Routes that don't require authentication
const PUBLIC_ROUTES = ["/login", "/api/auth/login", "/api/auth/refresh"];
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

function hasValidSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const hostOrigin = request.nextUrl.origin;

  if (origin) {
    return origin === hostOrigin;
  }

  if (referer) {
    try {
      return new URL(referer).origin === hostOrigin;
    } catch {
      return false;
    }
  }

  return false;
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  return res;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestedPath = `${pathname}${request.nextUrl.search}`;

  // Do not expose dev mode on non-local hosts.
  if (process.env.NODE_ENV !== "production" && !LOCAL_HOSTNAMES.has(request.nextUrl.hostname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "Development mode diblokir untuk host non-local. Jalankan mode production." },
        { status: 503 }
      );
    }
    return new NextResponse(
      "Development mode diblokir untuk host non-local. Jalankan npm run serve:prod.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  // Enforce HTTPS in production when behind proxy/load-balancer.
  if (process.env.NODE_ENV === "production") {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    if (forwardedProto === "http") {
      const httpsUrl = new URL(request.url);
      httpsUrl.protocol = "https:";
      return NextResponse.redirect(httpsUrl, 308);
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-current-path", requestedPath);

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return applySecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // Allow static files
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.endsWith(".ico") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".jpg")
  ) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // Check for access token
  const accessToken = request.cookies.get("access_token")?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;

  // Prevent authenticated users from re-opening login form.
  if (pathname === "/login" && (accessToken || refreshToken)) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/admin", request.url)));
  }

  // API routes — return 401 if no token
  if (pathname.startsWith("/api/")) {
    if (!accessToken && !refreshToken) {
      return applySecurityHeaders(
        NextResponse.json({ success: false, error: "Tidak terautentikasi." }, { status: 401 })
      );
    }

    // CSRF protection for cookie-authenticated unsafe methods.
    if (UNSAFE_METHODS.has(request.method)) {
      const isPublicAuthRoute = pathname.startsWith("/api/auth/login") || pathname.startsWith("/api/auth/refresh");
      if (!isPublicAuthRoute && !hasValidSameOrigin(request)) {
        return applySecurityHeaders(
          NextResponse.json({ success: false, error: "CSRF validation failed." }, { status: 403 })
        );
      }
    }

    return applySecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // Page routes — redirect to login if no token
  if (!accessToken && !refreshToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", requestedPath);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // Root "/" → redirect to /admin
  if (pathname === "/") {
    return applySecurityHeaders(NextResponse.redirect(new URL("/admin", request.url)));
  }

  return applySecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};