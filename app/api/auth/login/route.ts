import { NextRequest, NextResponse } from "next/server"

import {
  SESSION_COOKIE,
  SESSION_HOURS,
  createSessionToken,
  safeEqual,
  sessionSecret,
  verifyPassword,
  type Sesion,
} from "@/lib/auth"
import { buscarUsuario, normalizarUsuario, type UsuarioDb } from "@/lib/usuarios"

// Usuario que ya existía antes de haber usuarios: entra con la contraseña de Vercel (NAEM_ADMIN_PASSWORD).
const USUARIO_INICIAL = "naem"

export async function POST(request: NextRequest) {
  const secret = sessionSecret()
  const passwordInicial = process.env.NAEM_ADMIN_PASSWORD || ""
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Acceso no configurado" }, { status: 503 })
  }

  const body = (await request.json().catch(() => null)) as { usuario?: string; password?: string } | null
  const usuario = normalizarUsuario(body?.usuario) || USUARIO_INICIAL
  const password = String(body?.password || "")
  if (!password) {
    return NextResponse.json({ ok: false, error: "Escribe la contraseña" }, { status: 400 })
  }

  let fila: UsuarioDb | null = null
  let baseDisponible = true
  try {
    fila = await buscarUsuario(usuario)
  } catch (error) {
    console.error("Login: no se pudo consultar la tabla de usuarios", error)
    baseDisponible = false
  }

  let sesion: Omit<Sesion, "exp"> | null = null
  if (fila?.password_hash) {
    if (await verifyPassword(password, fila.password_hash)) {
      sesion = { u: fila.usuario, n: fila.nombre, r: fila.rol }
    }
  } else if (usuario === USUARIO_INICIAL && (fila || !baseDisponible)) {
    // El usuario inicial sigue usando su contraseña de siempre.
    if (passwordInicial && safeEqual(password, passwordInicial)) {
      sesion = { u: USUARIO_INICIAL, n: fila?.nombre || "NAEM", r: fila?.rol || "usuario" }
    }
  }

  if (!sesion) {
    if (!baseDisponible) {
      return NextResponse.json(
        { ok: false, error: "No se pudo comprobar el usuario. Inténtalo de nuevo en un momento." },
        { status: 503 },
      )
    }
    return NextResponse.json({ ok: false, error: "Usuario o contraseña incorrectos" }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, await createSessionToken(sesion, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * SESSION_HOURS,
  })
  return response
}
