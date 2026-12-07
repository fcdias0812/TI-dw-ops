import { useCallback, useEffect, useRef, useState } from 'react'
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
import { Dispositivos } from '../../pages/dispositivos/Dispositivos'
import { Estoque } from '../../pages/estoque/Estoque'
import { Sla } from '../../pages/sla/Sla'
import { Inicio } from '../../pages/Inicio'
import { LoteDetalhe } from '../../pages/lotes/LoteDetalhe'
import { Lotes } from '../../pages/lotes/Lotes'
import { SemAcesso } from '../../pages/SemAcesso'
import { Usuarios } from '../../pages/usuarios/Usuarios'
import { ConnectionNotices } from './ConnectionNotices'
import { PageHeader } from './PageHeader'
import { Sidebar } from './Sidebar'

/** Lote aberto segundo a entrada atual do histórico do navegador (ou null). */
function loteFromHistory(): string | null {
  return (history.state as { loteId?: string | null } | null)?.loteId ?? null
}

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
  // pallet aberto pelo QR Code da folha (endereço ?pallet=DW-0001)
  const [palletLink, setPalletLink] = useState(() => new URLSearchParams(window.location.search).get('pallet'))
  const scroller = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = usePersistentState('dwops.sidebarCollapsed', false)
  const isDesktop = useMediaQuery(DESKTOP)
  const current = t.pages[page] ? page : 'inicio'
  const access = accessOf(user?.role, current)
  const editable = canEdit(access)

  function navigate(id: PageId) {
    // saindo da página do lote pelo menu: tira a entrada do lote do histórico (como o
    // "Voltar"), para o botão de voltar não ficar com um passo que não faz nada
    if (loteFromHistory()) history.back()
    setPage(id)
    setLoteId(null) // clicar no menu sempre leva à lista, sem pesquisa
    setLotesQuery('')
    setLastLoteId(null)
    setPalletLink(null)
    setMobileOpen(false)
  }

  // QR Code do pallet: vai para Operação › Estoque com o pallet aberto, e o endereço volta ao normal
  useEffect(() => {
    if (!palletLink) return
    setPage('estoque')
    setLoteId(null)
    const url = new URL(window.location.href)
    url.searchParams.delete('pallet')
    history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  }, [palletLink, setPage, setLoteId])

  // a página do lote começa do topo; ao voltar, a lista rola até o lote que estava aberto
  useEffect(() => {
    if (loteId) scroller.current?.scrollTo({ top: 0 })
  }, [loteId])

  function openLote(id: string) {
    // cada lote aberto vira uma entrada no histórico do navegador: o botão de
    // voltar do mouse (ou do navegador) fecha a página do lote
    history.pushState({ loteId: id }, '')
    setLastLoteId(id)
    setLoteId(id)
  }

  // abrir um lote a partir do Início: vai para Operação › Lotes com a página dele aberta
  const openLoteFromHome = useCallback(
    (id: string) => {
      setPage('lotes')
      setLotesQuery('')
      history.pushState({ loteId: id }, '')
      setLastLoteId(id)
      setLoteId(id)
    },
    [setPage, setLoteId],
  )

  function closeLote() {
    // volta pelo histórico quando o lote foi aberto por ele, para não sobrar entrada
    if (loteFromHistory() === loteId) history.back()
    else setLoteId(null)
  }

  // ao abrir o sistema: se a entrada do histórico desta aba já diz qual lote
  // (ou a lista) estava aberto, ela manda (ex.: recarregou, ou outra aba mexeu
  // no lote guardado). Se não diz, e havia um lote guardado, cria a entrada da
  // lista embaixo dele, para o voltar ter para onde ir.
  const initialLoteId = useRef(loteId)
  useEffect(() => {
    const state = history.state as { loteId?: string | null } | null
    if (state && 'loteId' in state) {
      const id = state.loteId ?? null
      if (id !== initialLoteId.current) {
        if (id) setPage('lotes')
        setLoteId(id)
      }
    } else if (initialLoteId.current) {
      history.replaceState({ loteId: null }, '')
      history.pushState({ loteId: initialLoteId.current }, '')
    }
  }, [setPage, setLoteId])

  // botão de voltar/avançar do mouse ou do navegador
  useEffect(() => {
    function onPopState(e: PopStateEvent) {
      const id = (e.state as { loteId?: string | null } | null)?.loteId ?? null
      if (id) {
        setPage('lotes')
        setLastLoteId(id)
      }
      setLoteId(id)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [setPage, setLoteId])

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
        <PageHeader title={t.pages[current].title} description={t.pages[current].description} onOpenMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-8">
          {!canView(access) ? (
            <SemAcesso />
          ) : (
            <>
              {current === 'inicio' && <Inicio onOpenLote={openLoteFromHome} />}
              {current === 'lotes' &&
                (loteId ? (
                  <LoteDetalhe loteId={loteId} editable={editable} onBack={closeLote} />
                ) : (
                  <Lotes editable={editable} onOpen={openLote} query={lotesQuery} onQueryChange={setLotesQuery} focusId={lastLoteId} />
                ))}
              {current === 'estoque' && (
                <Estoque editable={editable} palletLink={palletLink} onPalletLinkUsed={() => setPalletLink(null)} />
              )}
              {current === 'clientes' && <Clientes editable={editable} />}
              {current === 'categoriasClientes' && <CategoriasClientes editable={editable} />}
              {current === 'dispositivos' && <Dispositivos editable={editable} />}
              {current === 'sla' && <Sla editable={editable} />}
              {current === 'usuarios' && <Usuarios editable={editable} />}
              {current === 'cargos' && <Cargos editable={editable} />}
              {current === 'auditoria' && <Auditoria />}
              {current === 'guiaVisual' && <GuiaVisual />}
            </>
          )}
        </main>
        <ConnectionNotices />
      </div>
    </div>
  )
}
