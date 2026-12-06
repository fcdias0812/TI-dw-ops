import { useState } from 'react'
import { useAuth } from '../../auth/context'
import { pageRoles, type PageId } from '../../config/navigation'
import { canAccess } from '../../config/permissions'
import { useI18n } from '../../i18n/context'
import { DESKTOP, useMediaQuery } from '../../lib/use-media-query'
import { usePersistentState } from '../../lib/use-persistent-state'
import { GuiaVisual } from '../../pages/GuiaVisual'
import { Inicio } from '../../pages/Inicio'
import { SemAcesso } from '../../pages/SemAcesso'
import { Usuarios } from '../../pages/usuarios/Usuarios'
import { PageHeader } from './PageHeader'
import { Sidebar } from './Sidebar'

/** Estrutura das telas depois de entrar: menu lateral + barra superior + conteúdo. */
export function AppShell() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [page, setPage] = usePersistentState<PageId>('dwops.page', 'inicio')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = usePersistentState('dwops.sidebarCollapsed', false)
  const isDesktop = useMediaQuery(DESKTOP)
  const current = t.pages[page] ? page : 'inicio'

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
          {!canAccess(user?.role, pageRoles(current)) ? (
            <SemAcesso />
          ) : (
            <>
              {current === 'inicio' && <Inicio onNavigate={navigate} />}
              {current === 'usuarios' && <Usuarios />}
              {current === 'guiaVisual' && <GuiaVisual />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
