// Usuarios del panel. Se guardan en MySQL (tabla app_usuarios) a través del flujo de n8n "Usuarios del panel".
// Solo se usa en el servidor (rutas /api).

import { textoAHex, type Rol } from "@/lib/auth"

export interface UsuarioDb {
  usuario: string
  nombre: string
  rol: Rol
  logo: string
  password_hash?: string
  creado_en?: string
}

const SECRET = process.env.NAEM_WEBHOOK_SECRET || ""

// Las direcciones salen de la del dashboard (misma cuenta de n8n), así no hace falta tocar Vercel.
function webhookUrl(ruta: string) {
  const base =
    process.env.NAEM_N8N_USUARIOS_BASE ||
    (() => {
      const dashboard = process.env.NAEM_N8N_DASHBOARD_WEBHOOK || ""
      const i = dashboard.indexOf("/webhook/")
      return i >= 0 ? dashboard.slice(0, i + "/webhook/".length) : ""
    })()
  return base ? `${base}${ruta}` : ""
}

const RUTAS = {
  buscar: "naem-usuarios-buscar-8e2f4a71c3",
  listar: "naem-usuarios-listar-8e2f4a71c3",
  guardar: "naem-usuarios-guardar-8e2f4a71c3",
  borrar: "naem-usuarios-borrar-8e2f4a71c3",
} as const

async function llamar(accion: keyof typeof RUTAS, body: Record<string, string>) {
  const url = webhookUrl(RUTAS[accion])
  if (!url || !SECRET) throw new Error("Faltan NAEM_N8N_DASHBOARD_WEBHOOK o NAEM_WEBHOOK_SECRET en Vercel")
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-naem-secret": SECRET },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`n8n usuarios respondió ${response.status}`)
  const data = await response.json().catch(() => null)
  return (Array.isArray(data) ? data : data ? [data] : []) as Record<string, unknown>[]
}

function normalizar(row: Record<string, unknown>): UsuarioDb | null {
  if (!row || !row.usuario) return null
  return {
    usuario: String(row.usuario),
    nombre: String(row.nombre || row.usuario),
    rol: row.rol === "admin" ? "admin" : "usuario",
    logo: typeof row.logo === "string" ? row.logo : "",
    password_hash: typeof row.password_hash === "string" ? row.password_hash : "",
    creado_en: row.creado_en ? String(row.creado_en) : "",
  }
}

export function normalizarUsuario(value: unknown) {
  return String(value || "").trim().toLowerCase()
}

export const USUARIO_VALIDO = /^[a-z0-9._-]{3,40}$/

export async function buscarUsuario(usuario: string) {
  const rows = await llamar("buscar", { usuario_hex: textoAHex(normalizarUsuario(usuario)) })
  return rows.map(normalizar).find(Boolean) ?? null
}

export async function listarUsuarios() {
  const rows = await llamar("listar", {})
  return rows.map(normalizar).filter((u): u is UsuarioDb => Boolean(u))
}

/** Crea o actualiza. Si passwordHash o logo vienen vacíos, se conserva el valor que ya había. */
export async function guardarUsuario(datos: {
  usuario: string
  nombre: string
  rol: Rol
  passwordHash: string
  logo: string
}) {
  await llamar("guardar", {
    usuario_hex: textoAHex(normalizarUsuario(datos.usuario)),
    nombre_hex: textoAHex(datos.nombre.trim()),
    rol_hex: textoAHex(datos.rol),
    password_hex: textoAHex(datos.passwordHash),
    logo_hex: textoAHex(datos.logo),
  })
}

export async function borrarUsuario(usuario: string) {
  await llamar("borrar", { usuario_hex: textoAHex(normalizarUsuario(usuario)) })
}
