"use client"

import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { ImageUp, Pencil, Trash2, UserPlus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Toast } from "@/components/ui/toast"
import { iniciales, olvidarSesion, useSesion } from "@/lib/use-sesion"
import { cn } from "@/lib/utils"

interface Usuario {
  usuario: string
  nombre: string
  rol: "admin" | "usuario"
  logo: string
  creado_en?: string
}

const VACIO = { usuario: "", nombre: "", password: "", rol: "usuario" as "admin" | "usuario", logo: "" }

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/15 disabled:opacity-60"

// Reduce el logo en el navegador (máx. 480×200) para que se guarde ligero.
async function prepararLogo(file: File): Promise<string> {
  const original = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"))
    reader.readAsDataURL(file)
  })
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error("El archivo no es una imagen válida"))
    el.src = original
  })
  const ancho = img.naturalWidth || 480
  const alto = img.naturalHeight || 200
  const escala = Math.min(1, 480 / ancho, 200 / alto)
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(ancho * escala))
  canvas.height = Math.max(1, Math.round(alto * escala))
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("No se pudo preparar la imagen")
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  let data = canvas.toDataURL("image/png")
  if (data.length > 280_000) data = canvas.toDataURL("image/webp", 0.85)
  if (data.length > 280_000) throw new Error("El logo es demasiado grande. Prueba con una imagen más sencilla.")
  return data
}

export function UsuariosPanel() {
  const sesion = useSesion()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorLista, setErrorLista] = useState("")
  const [form, setForm] = useState(VACIO)
  const [editando, setEditando] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState("")
  const [confirmarBorrar, setConfirmarBorrar] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const cerrarToast = useCallback(() => setToast(null), [])

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorLista("")
    try {
      const r = await fetch("/api/usuarios", { cache: "no-store" })
      const data = await r.json().catch(() => null)
      if (!r.ok || !data?.ok) throw new Error(data?.error || "No se pudo cargar la lista de usuarios")
      setUsuarios(data.usuarios || [])
    } catch (e) {
      setErrorLista(e instanceof Error ? e.message : "No se pudo cargar la lista de usuarios")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const limpiar = () => {
    setForm(VACIO)
    setEditando(null)
    setErrorForm("")
    if (fileRef.current) fileRef.current.value = ""
  }

  const editar = (u: Usuario) => {
    setForm({ usuario: u.usuario, nombre: u.nombre, password: "", rol: u.rol, logo: "" })
    setEditando(u.usuario)
    setErrorForm("")
    if (fileRef.current) fileRef.current.value = ""
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const elegirLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setErrorForm("")
    try {
      const logo = await prepararLogo(file)
      setForm((f) => ({ ...f, logo }))
    } catch (e) {
      setErrorForm(e instanceof Error ? e.message : "No se pudo leer el logo")
      event.target.value = ""
    }
  }

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setGuardando(true)
    setErrorForm("")
    try {
      const r = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await r.json().catch(() => null)
      if (!r.ok || !data?.ok) throw new Error(data?.error || "No se pudo guardar el usuario")
      if (sesion && form.usuario.trim().toLowerCase() === sesion.usuario) olvidarSesion()
      setToast(data.nuevo ? "Usuario dado de alta" : "Usuario actualizado")
      limpiar()
      cargar()
    } catch (e) {
      setErrorForm(e instanceof Error ? e.message : "No se pudo guardar el usuario")
    } finally {
      setGuardando(false)
    }
  }

  const borrar = async (usuario: string) => {
    setConfirmarBorrar(null)
    const r = await fetch(`/api/usuarios?usuario=${encodeURIComponent(usuario)}`, { method: "DELETE" })
    const data = await r.json().catch(() => null)
    if (!r.ok || !data?.ok) {
      setErrorLista(data?.error || "No se pudo borrar el usuario")
      return
    }
    setToast("Usuario borrado")
    if (editando === usuario) limpiar()
    cargar()
  }

  const logoActual = form.logo || (editando ? usuarios.find((u) => u.usuario === editando)?.logo : "") || ""

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={guardar} className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {editando ? <Pencil className="size-4 text-brand" /> : <UserPlus className="size-4 text-brand" />}
            <h2 className="text-sm font-semibold text-foreground">
              {editando ? `Editar usuario «${editando}»` : "Dar de alta un usuario"}
            </h2>
          </div>
          {editando && (
            <Button type="button" variant="ghost" size="sm" onClick={limpiar}>
              <X /> Cancelar
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">Usuario (para entrar)</span>
            <input
              className={inputClass}
              value={form.usuario}
              onChange={(e) => setForm((f) => ({ ...f, usuario: e.target.value.toLowerCase().replace(/\s+/g, "") }))}
              placeholder="por ejemplo: empresa1"
              autoCapitalize="none"
              spellCheck={false}
              disabled={Boolean(editando)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">Nombre de la empresa</span>
            <input
              className={inputClass}
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              placeholder="por ejemplo: Empresa Ejemplo SL"
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">
              Contraseña {editando && <span className="font-normal text-muted-foreground">(déjala vacía para no cambiarla)</span>}
            </span>
            <input
              className={inputClass}
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Mínimo 8 caracteres"
              minLength={8}
              required={!editando}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">Tipo de usuario</span>
            <select
              className={inputClass}
              value={form.rol}
              onChange={(e) => setForm((f) => ({ ...f, rol: e.target.value === "admin" ? "admin" : "usuario" }))}
            >
              <option value="usuario">Usuario normal</option>
              <option value="admin">Administrador (puede crear usuarios)</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-dashed border-border p-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-44 shrink-0 items-center justify-center rounded-md bg-muted/50">
            {logoActual ? (
              <img src={logoActual} alt="Logo" className="max-h-14 max-w-40 object-contain" />
            ) : (
              <span className="text-xs text-muted-foreground">Sin logo</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">Logo de la empresa</span>
            <span className="text-xs text-muted-foreground">
              PNG, JPG, WEBP o SVG. Es lo que verá este usuario arriba a la izquierda al entrar.
            </span>
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <ImageUp /> {logoActual ? "Cambiar logo" : "Subir logo"}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={elegirLogo}
              />
            </div>
          </div>
        </div>

        {errorForm && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{errorForm}</div>}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Dar de alta"}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3">
          <h2 className="text-sm font-semibold text-foreground">Usuarios ({usuarios.length})</h2>
        </div>
        {errorLista && <div className="m-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{errorLista}</div>}
        {cargando ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">Cargando usuarios…</p>
        ) : (
          <ul className="divide-y divide-border">
            {usuarios.map((u) => (
              <li key={u.usuario} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                <div className="flex h-12 w-36 shrink-0 items-center justify-center rounded-md bg-muted/40">
                  {u.logo ? (
                    <img src={u.logo} alt={u.nombre} className="max-h-10 max-w-32 object-contain" />
                  ) : (
                    <span className="flex size-8 items-center justify-center rounded-full bg-brand-muted text-[11px] font-semibold text-brand">
                      {iniciales(u.nombre)}
                    </span>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">{u.nombre}</span>
                  <span className="truncate text-xs text-muted-foreground">Usuario: {u.usuario}</span>
                </div>
                <span
                  className={cn(
                    "w-fit rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    u.rol === "admin" ? "border-brand/20 bg-brand-muted text-brand" : "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {u.rol === "admin" ? "Administrador" : "Usuario"}
                </span>
                <div className="flex gap-1.5">
                  <Button type="button" variant="outline" size="sm" onClick={() => editar(u)}>
                    <Pencil /> Editar
                  </Button>
                  {u.usuario !== sesion?.usuario &&
                    (confirmarBorrar === u.usuario ? (
                      <>
                        <Button type="button" variant="destructive" size="sm" onClick={() => borrar(u.usuario)}>
                          Sí, borrar
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmarBorrar(null)}>
                          No
                        </Button>
                      </>
                    ) : (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmarBorrar(u.usuario)}>
                        <Trash2 /> Borrar
                      </Button>
                    ))}
                </div>
              </li>
            ))}
            {usuarios.length === 0 && !errorLista && (
              <li className="px-5 py-6 text-sm text-muted-foreground">Todavía no hay usuarios.</li>
            )}
          </ul>
        )}
      </div>

      {toast && <Toast message={toast} onClose={cerrarToast} />}
    </div>
  )
}
