"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { ENEHIXPRO_LOGO } from "@/lib/marca"
import { navAdmin, navInferior, navPrincipal, type NavItem } from "@/lib/nav"
import { iniciales, useSesion } from "@/lib/use-sesion"


function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      // Carga cada pestaña por adelantado para que al pulsarla se abra al instante.
      prefetch
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
        active
          ? "bg-sidebar-accent font-medium text-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
      )}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-brand" />
      )}
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors",
          active ? "text-brand" : "text-muted-foreground/80 group-hover:text-foreground",
        )}
        strokeWidth={1.75}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

export function AppSidebar() {
  const pathname = usePathname()
  const sesion = useSesion()
  const nombre = sesion?.nombre || ""
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
      <div className="flex h-[88px] items-center border-b border-sidebar-border px-5">
        {sesion?.logo ? (
          // Logo del usuario que ha entrado.
          <img src={sesion.logo} alt={nombre} className="block max-h-14 max-w-[180px] object-contain" />
        ) : (
          <span className="truncate text-xl font-semibold tracking-tight text-foreground">{nombre}</span>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/60">
          Panel
        </p>
        {navPrincipal.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <div className="border-t border-sidebar-border px-3 py-3">
        {[...(sesion?.rol === "admin" ? navAdmin : []), ...navInferior].map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        <div className="mt-2 flex items-center gap-2.5 rounded-md px-2.5 py-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-muted text-[11px] font-semibold text-brand">
            {iniciales(nombre)}
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-medium text-foreground">{nombre}</span>
            <span className="truncate text-[11px] text-muted-foreground">
              {sesion?.rol === "admin" ? "Administrador" : "Equipo comercial"}
            </span>
          </div>
        </div>

        <div className="mt-2 border-t border-sidebar-border/70 px-2.5 pt-3">
          <span className="block text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground/55">
            Desarrollado por
          </span>
          <div className="mt-2 px-0.5">
            <img
              src={ENEHIXPRO_LOGO}
              alt="Enehixpro"
              className="block h-auto w-[158px] object-contain"
            />
          </div>
        </div>
      </div>
    </aside>
  )
}
