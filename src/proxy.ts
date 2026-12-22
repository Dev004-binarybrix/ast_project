import { NextResponse, type NextRequest } from "next/server";
import { openSession } from "./lib/session-token";
import { getUserById, readyUsers } from "./lib/users";

function recentCookie(request: NextRequest, response: NextResponse) {
  if (request.nextUrl.pathname !== "/results") return response;
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) return response;
  let previous: string[] = [];
  try {
    const parsed = JSON.parse(request.cookies.get("ast_recent")?.value ?? "[]") as unknown;
    previous = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    previous = [];
  }
  const next = [query, ...previous.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 6);
  response.cookies.set("ast_recent", JSON.stringify(next), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || /\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next();
  }

  await readyUsers();
  const session = openSession(request.cookies.get("ast_session")?.value);
  const user = session ? getUserById(session.uid) : null;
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

  return recentCookie(request, NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
