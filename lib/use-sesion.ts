"use client"

import { useEffect, useState } from "react"

export interface SesionCliente {
  usuario: string
  nombre: string
  rol: "admin" | "usuario"
  logo: string
}

const CLAVE = "panel-sesion-v1"
let enMemoria: SesionCliente | null = null
let pendiente: Promise<SesionCliente | null> | null = null

function leerGuardada(): SesionCliente | null {
  if (enMemoria) return enMemoria
  try {
    const raw = sessionStorage.getItem(CLAVE)
    return raw ? (JSON.parse(raw) as SesionCliente) : null
  } catch {
    return null
  }
}

function pedir() {
  pendiente ??= fetch("/api/me", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.ok) return null
      const s: SesionCliente = {
        usuario: String(data.usuario || ""),
        nombre: String(data.nombre || data.usuario || ""),
        rol: data.rol === "admin" ? "admin" : "usuario",
        logo: String(data.logo || ""),
      }
      enMemoria = s
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify(s))
      } catch {}
      return s
    })
    .catch(() => null)
    .finally(() => {
      pendiente = null
    })
  return pendiente
}

/** Borra lo guardado (al entrar, salir o cambiar el propio logo). */
export function olvidarSesion() {
  enMemoria = null
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {}
}

/** Usuario que ha entrado, con su nombre y logo. */
export function useSesion() {
  const [sesion, setSesion] = useState<SesionCliente | null>(null)

  useEffect(() => {
    const guardada = leerGuardada()
    if (guardada) {
      setSesion(guardada)
      return
    }
    let vivo = true
    pedir().then((s) => {
      if (vivo && s) setSesion(s)
    })
    return () => {
      vivo = false
    }
  }, [])

  return sesion
}

export function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return "··"
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[1][0]).toUpperCase()
}

export async function cerrarSesion() {
  olvidarSesion()
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null)
  window.location.href = "/login"
}
