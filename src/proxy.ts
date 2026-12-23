import { NextResponse, type NextRequest } from "next/server";
import { openSession } from "./lib/session-token";
import { getUserById, readyUsers } from "./lib/users";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || /\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next();
  }

  await readyUsers();
  const session = openSession(request.cookies.get("ast_session")?.value);
  const user = session ? await getUserById(session.uid) : null;
  const active = user?.enabled ? user : null;

  if (session && !active) {
    const response = NextResponse.redirect(new URL("/login?error=disabled", request.url));
    response.cookies.delete("ast_session");
    return response;
  }

  const staffRoute = pathname.startsWith("/search") || pathname.startsWith("/results") || pathname.startsWith("/product");
  const adminRoute = pathname.startsWith("/admin");

  if (!active && (staffRoute || adminRoute)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (active?.role === "admin" && staffRoute) {
    return NextResponse.redirect(new URL("/admin/users", request.url));
  }

  if (active && active.role !== "admin" && adminRoute) {
    return NextResponse.redirect(new URL("/search", request.url));
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL(active ? (active.role === "admin" ? "/admin/users" : "/search") : "/login", request.url));
  }

  if (active && pathname === "/login") {
    return NextResponse.redirect(new URL(active.role === "admin" ? "/admin/users" : "/search", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
