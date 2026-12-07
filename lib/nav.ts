import {
  Building2,
  Crown,
  LayoutGrid,
  Map,
  Settings,
  Sparkles,
  Target,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  titulo: string
  subtitulo: string
}

export const navPrincipal: NavItem[] = [
  {
    href: "/",
    label: "Resumen",
    icon: LayoutGrid,
    titulo: "Resumen",
    subtitulo:
      "Visión general de la actividad comercial y nuevas oportunidades detectadas.",
  },
  {
    href: "/oportunidades",
    label: "Oportunidades",
    icon: Target,
    titulo: "Oportunidades",
    subtitulo: "Ofertas de empleo detectadas automáticamente en tu zona.",
  },
  {
    href: "/empresas",
    label: "Empresas",
    icon: Building2,
    titulo: "Empresas",
    subtitulo: "Empresas que están contratando y su estado comercial.",
  },
  {
    href: "/mapa",
    label: "Mapa",
    icon: Map,
    titulo: "Mapa",
    subtitulo: "Distribución geográfica de la actividad de contratación.",
  },
  {
    href: "/perfiles",
    label: "Perfiles",
    icon: Users,
    titulo: "Perfiles",
    subtitulo: "Perfiles profesionales monitorizados por el sistema.",
  },
]

export const navInferior: NavItem[] = [
  {
    href: "/planes",
    label: "Planes",
    icon: Crown,
    titulo: "Planes",
    subtitulo: "Elige cuántas empresas quieres conseguir cada mes.",
  },
  {
    href: "/ajustes",
    label: "Ajustes",
    icon: Settings,
    titulo: "Ajustes",
    subtitulo: "Configuración de la cuenta, zonas y fuentes de datos.",
  },
]

// Solo lo ve el administrador.
export const navAdmin: NavItem[] = [
  {
    href: "/usuarios",
    label: "Usuarios",
    icon: UserCog,
    titulo: "Usuarios",
    subtitulo: "Da de alta usuarios y sube el logo que verá cada uno al entrar.",
  },
]

export const marcaIcon = Sparkles

export function findNavItem(pathname: string): NavItem | undefined {
  const all = [...navPrincipal, ...navInferior, ...navAdmin]
  if (pathname === "/") return all[0]
  return all.find((i) => i.href !== "/" && pathname.startsWith(i.href))
}
