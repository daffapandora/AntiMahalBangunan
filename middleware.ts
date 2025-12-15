// middleware.ts
// Route protection middleware
// Protects /admin routes from unauthorized access

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";import { Role } from "./lib/types";
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Define protected routes
  const isAdminRoute = path.startsWith("/admin");
  const isCashierRoute = path.startsWith("/cashier");
  const isAuthRoute = path.startsWith("/login");

  // Get session from cookies
  const token = request.cookies.get("auth-token")?.value;
  const userRole = request.cookies.get("user-role")?.value;

  // If accessing admin routes
  if (isAdminRoute) {
    // Not logged in - redirect to login
    if (!token) {
      return NextResponse.redirect(new URL("/login?redirect=/admin", request.url));
    }

    // Logged in but not admin - redirect to unauthorized
    if (userRole !== "ADMIN") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    // Admin user - allow access
    return NextResponse.next();
  }

  // If accessing cashier routes
  if (isCashierRoute) {
    // Not logged in - redirect to login
    if (!token) {
      return NextResponse.redirect(new URL("/login?redirect=/cashier", request.url));
    }

    // Logged in - allow access (both admin and cashier can access)
    return NextResponse.next();
  }

  // If accessing login page while already logged in
  if (isAuthRoute && token) {
    // Redirect based on role
    if (userRole === Role.ADMIN) {
      return NextResponse.redirect(new URL("/admin", request.url));
    } else {
      return NextResponse.redirect(new URL("/cashier", request.url));
    }
  }

  // Allow all other routes
  return NextResponse.next();
}

// Configure which routes to run middleware on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.gif$|.*\\.svg$).*)",
  ],
};
