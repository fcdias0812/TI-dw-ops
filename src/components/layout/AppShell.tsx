import { useState } from 'react'
import { useAuth } from '../../auth/context'
import { type PageId } from '../../config/navigation'
import { canEdit, canView } from '../../config/permissions'
import { useCargos } from '../../data/cargos-context'
import { useI18n } from '../../i18n/context'
import { DESKTOP, useMediaQuery } from '../../lib/use-media-query'
import { usePersistentState } from '../../lib/use-persistent-state'
import { GuiaVisual } from '../../pages/GuiaVisual'
import { Auditoria } from '../../pages/auditoria/Auditoria'
import { Cargos } from '../../pages/cargos/Cargos'
import { CategoriasClientes } from '../../pages/categorias-clientes/CategoriasClientes'
import { Clientes } from '../../pages/clientes/Clientes'
import { Inicio } from '../../pages/Inicio'
import { Lotes } from '../../pages/lotes/Lotes'
import { SemAcesso } from '../../pages/SemAcesso'
import { Usuarios } from '../../pages/usuarios/Usuarios'
import { PageHeader } from './PageHeader'
import { Sidebar } from './Sidebar'

/** Estrutura das telas depois de entrar: menu lateral + barra superior + conteúdo. */
export function AppShell() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { accessOf } = useCargos()
  const [page, setPage] = usePersistentState<PageId>('dwops.page', 'inicio')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = usePersistentState('dwops.sidebarCollapsed', false)
  const isDesktop = useMediaQuery(DESKTOP)
  const current = t.pages[page] ? page : 'inicio'
  const access = accessOf(user?.role, current)
  const editable = canEdit(access)

  function navigate(id: PageId) {
    setPage(id)
    setMobileOpen(false)
  }

  return (
    <div className="flex h-full">
      <Sidebar
        current={current}
        onNavigate={navigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed && isDesktop}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <PageHeader
          title={t.pages[current].title}
          description={t.pages[current].description}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-8">
          {!canView(access) ? (
            <SemAcesso />
          ) : (
            <>
              {current === 'inicio' && <Inicio onNavigate={navigate} />}
              {current === 'lotes' && <Lotes editable={editable} />}
              {current === 'clientes' && <Clientes editable={editable} />}
              {current === 'categoriasClientes' && <CategoriasClientes editable={editable} />}
              {current === 'usuarios' && <Usuarios editable={editable} />}
              {current === 'cargos' && <Cargos editable={editable} />}
              {current === 'auditoria' && <Auditoria />}
              {current === 'guiaVisual' && <GuiaVisual />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
