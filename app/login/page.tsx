"use client"

import { type FormEvent, useEffect, useState } from "react"
import { LockKeyhole } from "lucide-react"

import { ENEHIXPRO_LOGO } from "@/lib/marca"
import { olvidarSesion } from "@/lib/use-sesion"

export default function LoginPage() {
  const [usuario, setUsuario] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [configError, setConfigError] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setConfigError(params.get("config") === "1")
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, password }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || data?.ok !== true) {
        setError(data?.error || "No se ha podido iniciar sesión")
        return
      }

      olvidarSesion()
      const params = new URLSearchParams(window.location.search)
      const next = params.get("next")
      window.location.href = next && next.startsWith("/") ? next : "/"
    } catch {
      setError("No se ha podido conectar con el servidor")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f8fb] px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-2xl font-semibold tracking-tight text-foreground">Inteligencia comercial</div>
          <div className="mt-1 text-xs text-muted-foreground">Oportunidades de empleo y empresas que contratan</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand">
              <LockKeyhole className="size-5" strokeWidth={1.8} />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">Acceso privado</h1>
              <p className="text-xs text-muted-foreground">Introduce tu usuario y tu contraseña.</p>
            </div>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-3">
            <label className="text-xs font-medium text-foreground" htmlFor="usuario">Usuario</label>
            <input
              id="usuario"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={usuario}
              onChange={(event) => setUsuario(event.target.value)}
              placeholder="Tu usuario"
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/15"
              autoFocus
              required
            />

            <label className="mt-1 text-xs font-medium text-foreground" htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña de acceso"
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/15"
              required
            />

            {(error || configError) && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {configError ? "El acceso todavía no está configurado en producción." : error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !password || !usuario}
              className="mt-1 inline-flex h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Comprobando…" : "Entrar"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">Panel privado · Acceso solo para personal autorizado</p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground/55">Desarrollado por</span>
          <img src={ENEHIXPRO_LOGO} alt="Enehixpro" className="block h-auto w-[130px] object-contain" />
        </div>
      </div>
    </div>
  )
}
