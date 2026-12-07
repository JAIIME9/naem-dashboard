// Sesiones y contraseñas. Solo usa Web Crypto, así funciona igual en proxy.ts y en las rutas /api.

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const SESSION_COOKIE = "naem_admin_session"
export const SESSION_HOURS = 12

export type Rol = "admin" | "usuario"

export interface Sesion {
  u: string // usuario
  n: string // nombre que se muestra
  r: Rol
  exp: number // caducidad, en milisegundos
}

function toHex(bytes: ArrayBuffer | Uint8Array) {
  return Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

function fromHex(hex: string) {
  const clean = hex.length % 2 === 0 ? hex : ""
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return out
}

/** Texto -> hexadecimal UTF-8 (así se envía a n8n/MySQL sin riesgo de inyección SQL). */
export function textoAHex(value: string) {
  return toHex(encoder.encode(value))
}

function b64urlEncode(text: string) {
  const bytes = encoder.encode(text)
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function b64urlDecode(value: string) {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4)
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return decoder.decode(bytes)
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Clave para firmar las sesiones. Sale de variables que ya existen en Vercel. */
export function sessionSecret() {
  const admin = process.env.NAEM_ADMIN_PASSWORD || ""
  if (!admin) return ""
  return `${process.env.NAEM_SESSION_SECRET || ""}|${admin}|${process.env.NAEM_WEBHOOK_SECRET || ""}`
}

async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)))
}

export async function createSessionToken(sesion: Omit<Sesion, "exp">, secret: string) {
  const payload = b64urlEncode(
    JSON.stringify({ ...sesion, exp: Date.now() + SESSION_HOURS * 3_600_000 } satisfies Sesion),
  )
  return `${payload}.${await hmac(secret, `sesion-v2.${payload}`)}`
}

export async function verifySessionToken(token: string, secret: string): Promise<Sesion | null> {
  if (!token || !secret) return null
  const [payload, firma] = token.split(".")
  if (!payload || !firma) return null
  const esperada = await hmac(secret, `sesion-v2.${payload}`)
  if (!safeEqual(firma, esperada)) return null
  try {
    const s = JSON.parse(b64urlDecode(payload)) as Sesion
    if (!s?.u || typeof s.exp !== "number" || s.exp < Date.now()) return null
    return { u: String(s.u), n: String(s.n || s.u), r: s.r === "admin" ? "admin" : "usuario", exp: s.exp }
  } catch {
    return null
  }
}

// Contraseñas: PBKDF2-SHA256 con sal aleatoria. En la base de datos nunca se guarda la contraseña.
const PBKDF2_ITERACIONES = 100_000

async function pbkdf2(password: string, salt: Uint8Array, iteraciones: number) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"])
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iteraciones },
    key,
    256,
  )
  return toHex(bits)
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2_sha256$${PBKDF2_ITERACIONES}$${toHex(salt)}$${await pbkdf2(password, salt, PBKDF2_ITERACIONES)}`
}

export async function verifyPassword(password: string, stored: string) {
  const [tipo, iter, saltHex, hashHex] = String(stored || "").split("$")
  const iteraciones = Number(iter)
  if (tipo !== "pbkdf2_sha256" || !iteraciones || !saltHex || !hashHex) return false
  const calculado = await pbkdf2(password, fromHex(saltHex), iteraciones)
  return safeEqual(calculado, hashHex)
}
