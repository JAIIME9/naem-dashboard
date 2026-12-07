import { NextResponse } from "next/server"

import { sesionActual } from "@/lib/sesion-server"
import { buscarUsuario } from "@/lib/usuarios"

// Datos del usuario que ha entrado: nombre, rol y su logo.
export async function GET() {
  const sesion = await sesionActual()
  if (!sesion) return NextResponse.json({ ok: false }, { status: 401 })

  let nombre = sesion.n
  let logo = ""
  try {
    const fila = await buscarUsuario(sesion.u)
    if (fila) {
      nombre = fila.nombre
      logo = fila.logo
    }
  } catch (error) {
    console.error("No se pudo leer el usuario", error)
  }

  return NextResponse.json(
    { ok: true, usuario: sesion.u, nombre, rol: sesion.r, logo },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
