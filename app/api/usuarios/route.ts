import { NextRequest, NextResponse } from "next/server"

import { hashPassword } from "@/lib/auth"
import { sesionActual } from "@/lib/sesion-server"
import {
  USUARIO_VALIDO,
  borrarUsuario,
  buscarUsuario,
  guardarUsuario,
  listarUsuarios,
  normalizarUsuario,
} from "@/lib/usuarios"

const LOGO_MAX = 300_000 // caracteres del logo ya reducido en el navegador

async function soloAdmin() {
  const sesion = await sesionActual()
  return sesion?.r === "admin" ? sesion : null
}

function error(mensaje: string, status = 400) {
  return NextResponse.json({ ok: false, error: mensaje }, { status })
}

export async function GET() {
  if (!(await soloAdmin())) return error("Solo el administrador puede ver los usuarios", 403)
  try {
    const usuarios = (await listarUsuarios()).map(({ password_hash: _omit, ...u }) => u)
    return NextResponse.json({ ok: true, usuarios })
  } catch (e) {
    console.error(e)
    return error("No se pudo leer la lista de usuarios. ¿Está activo el flujo de usuarios en n8n?", 502)
  }
}

export async function POST(request: NextRequest) {
  const admin = await soloAdmin()
  if (!admin) return error("Solo el administrador puede dar de alta usuarios", 403)

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const usuario = normalizarUsuario(body?.usuario)
  const nombre = String(body?.nombre || "").trim()
  const password = String(body?.password || "")
  const rol = body?.rol === "admin" ? "admin" : "usuario"
  const logo = String(body?.logo || "")

  if (!USUARIO_VALIDO.test(usuario)) {
    return error("El usuario debe tener entre 3 y 40 letras o números, sin espacios ni acentos")
  }
  if (!nombre || nombre.length > 120) return error("Escribe el nombre de la empresa")
  if (password && password.length < 8) return error("La contraseña debe tener al menos 8 caracteres")
  if (logo && (!/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(logo) || logo.length > LOGO_MAX)) {
    return error("El logo no es válido o es demasiado grande")
  }
  if (usuario === admin.u && rol !== "admin") return error("No puedes quitarte a ti mismo el rol de administrador")

  try {
    const existente = await buscarUsuario(usuario)
    if (!existente && !password) return error("Escribe una contraseña para el usuario nuevo")
    await guardarUsuario({
      usuario,
      nombre,
      rol,
      passwordHash: password ? await hashPassword(password) : "",
      logo,
    })
    return NextResponse.json({ ok: true, nuevo: !existente })
  } catch (e) {
    console.error(e)
    return error("No se pudo guardar el usuario. ¿Está activo el flujo de usuarios en n8n?", 502)
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await soloAdmin()
  if (!admin) return error("Solo el administrador puede borrar usuarios", 403)
  const usuario = normalizarUsuario(request.nextUrl.searchParams.get("usuario"))
  if (!usuario) return error("Falta el usuario")
  if (usuario === admin.u) return error("No puedes borrar tu propio usuario")
  try {
    await borrarUsuario(usuario)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return error("No se pudo borrar el usuario", 502)
  }
}
