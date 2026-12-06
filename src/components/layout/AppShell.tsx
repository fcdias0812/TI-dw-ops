import { useEffect, useRef, useState } from 'react'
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
import { LoteDetalhe } from '../../pages/lotes/LoteDetalhe'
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
  // lote aberto na página dele (dentro de Lotes); null = lista
  const [loteId, setLoteId] = usePersistentState<string | null>('dwops.loteId', null)
  // pesquisa da lista de lotes e o último lote aberto: continuam ao voltar da página do lote
  const [lotesQuery, setLotesQuery] = useState('')
  const [lastLoteId, setLastLoteId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = usePersistentState('dwops.sidebarCollapsed', false)
  const isDesktop = useMediaQuery(DESKTOP)
  const current = t.pages[page] ? page : 'inicio'
  const access = accessOf(user?.role, current)
  const editable = canEdit(access)

  function navigate(id: PageId) {
    setPage(id)
    setLoteId(null) // clicar no menu sempre leva à lista, sem pesquisa
    setLotesQuery('')
    setLastLoteId(null)
    setMobileOpen(false)
  }

  // a página do lote começa do topo; ao voltar, a lista rola até o lote que estava aberto
  useEffect(() => {
    if (loteId) scroller.current?.scrollTo({ top: 0 })
  }, [loteId])

  function openLote(id: string) {
    setLastLoteId(id)
    setLoteId(id)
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

      <div ref={scroller} className="flex min-w-0 flex-1 flex-col overflow-y-auto">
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
              {current === 'lotes' &&
                (loteId ? (
                  <LoteDetalhe loteId={loteId} editable={editable} onBack={() => setLoteId(null)} />
                ) : (
                  <Lotes
                    editable={editable}
                    onOpen={openLote}
                    query={lotesQuery}
                    onQueryChange={setLotesQuery}
                    focusId={lastLoteId}
                  />
                ))}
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
