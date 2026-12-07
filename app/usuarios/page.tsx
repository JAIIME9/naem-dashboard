import { PageHeader } from "@/components/page-header"
import { UsuariosPanel } from "@/components/usuarios/usuarios-panel"

export default function UsuariosPage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-5 sm:p-6 lg:p-8">
      <PageHeader />
      <UsuariosPanel />
    </div>
  )
}
