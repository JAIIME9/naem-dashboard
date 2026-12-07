import { NextRequest, NextResponse } from "next/server"

import { SESSION_COOKIE, sessionSecret, verifySessionToken } from "@/lib/auth"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname === "/login" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  ) {
    return NextResponse.next()
  }

  const secret = sessionSecret()
  if (!secret) {
    const login = new URL("/login", request.url)
    login.searchParams.set("config", "1")
    return NextResponse.redirect(login)
  }

  const sesion = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value || "", secret)

  if (!sesion) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "Sesión caducada" }, { status: 401 })
    }
    const login = new URL("/login", request.url)
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(login)
  }

  // La gestión de usuarios es solo para el administrador.
  if ((pathname === "/usuarios" || pathname.startsWith("/usuarios/") || pathname.startsWith("/api/usuarios")) && sesion.r !== "admin") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "Solo para el administrador" }, { status: 403 })
    }
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
