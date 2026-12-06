import { History, MoreHorizontal, Pencil, Plus, UserRoundPen } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../components/ui/Menu'
import { SlaBadge } from '../../components/ui/SlaBadge'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { SearchInput } from '../../components/ui/SearchInput'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { useClientes } from '../../data/clientes-context'
import { currentResponsible, dateOnly, useLotes, type Lote } from '../../data/lotes-context'
import { SLA_PAUSE_STAGE } from '../../config/processing'
import { useSla } from '../../data/sla-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { loteSla } from '../../lib/lote-sla'
import { useNow } from '../../lib/use-now'
import { LoteFormDialog } from './LoteFormDialog'
import { ResponsibleDialog } from './ResponsibleDialog'
import { ResponsibleHistoryDialog } from './ResponsibleHistoryDialog'

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; lote: Lote }
  | { kind: 'responsible'; lote: Lote }
  | { kind: 'history'; lote: Lote }
  | null

/** Busca sem diferença de maiúsculas e acentos. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface LotesProps {
  /** Cargo com permissão Editar; só Ver = lista e histórico, sem cadastrar nem alterar. */
  editable: boolean
  /** Abre a página do lote (clique na linha ou no código). */
  onOpen: (id: string) => void
  /** Pesquisa (fica guardada fora da tela, para continuar ao voltar da página do lote). */
  query: string
  onQueryChange: (query: string) => void
  /** Lote que estava aberto: o código dele recebe o foco ao voltar. */
  focusId?: string | null
}

/** Operação › Lotes: lotes que chegam na empresa e quem é responsável por cada um. */
export function Lotes({ editable, onOpen, query, onQueryChange: setQuery, focusId }: LotesProps) {
  const { t, lang, formatDate, formatDateTime } = useI18n()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const { users } = useUsers()
  const sla = useSla()
  const now = useNow()
  // tempo útil e % da meta de cada lote (recalcula a cada minuto)
  const slaById = useMemo(() => new Map(lotes.map((x) => [x.id, loteSla(x, sla, now)])), [lotes, sla, now])
  const l = t.lotes
  const [dialog, setDialog] = useState<DialogState>(null)
  // ao voltar da página do lote, o foco (e a rolagem) volta para o código dele
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!focusId) return
    listRef.current?.querySelector<HTMLElement>(`[data-lote-id="${CSS.escape(focusId)}"]`)?.focus()
  }, [focusId])

  // nomes de agora (a pessoa ou o cliente pode ter sido renomeado depois)
  const clienteName = (id: string) => clientes.find((c) => c.id === id)?.name ?? '—'
  const personName = (userId: string, fallback: string) => users.find((u) => u.id === userId)?.name ?? fallback

  const rows = useMemo(() => {
    const q = plain(query.trim())
    const name = (id: string) => clientes.find((c) => c.id === id)?.name ?? ''
    const responsible = (x: Lote) => {
      const r = currentResponsible(x)
      return r ? (users.find((u) => u.id === r.userId)?.name ?? r.userName) : ''
    }
    return lotes
      .filter((x) => !q || [x.code, name(x.clienteId), responsible(x)].some((s) => plain(s).includes(q)))
      .sort((a, b) => b.arrivalDate.localeCompare(a.arrivalDate) || a.code.localeCompare(b.code, lang, { numeric: true }))
  }, [lotes, clientes, users, query, lang])

  const close = () => setDialog(null)
  // a janela usa o lote como está agora (não a cópia de quando foi aberta)
  const live = (x: Lote) => lotes.find((y) => y.id === x.id) ?? x

  const allColumns: (Column<Lote> | false)[] = [
    { key: 'code', header: l.colCode, kind: 'code', render: (x) => (
        <span className="whitespace-nowrap">
          <RowLink label={fill(l.open, { code: x.code })} onClick={() => onOpen(x.id)} data-lote-id={x.id}>
            {x.code}
          </RowLink>
        </span>
      ),
    },
    { key: 'client', header: l.colClient, kind: 'text', render: (x) => <span className="block min-w-36">{clienteName(x.clienteId)}</span> },
    {
      key: 'stageSla',
      header: l.colStageSla,
      kind: 'text',
      render: (x) => {
        const s = slaById.get(x.id) ?? loteSla(x, sla, now)
        if (s.finished) return <StatusBadge tone="success" label={l.finished} />
        return (
          <div className="flex min-w-36 flex-col items-start gap-1">
            {s.current === SLA_PAUSE_STAGE ? <SlaBadge paused /> : <SlaBadge percent={s.stage.percent} />}
            <span className="text-xs text-subtle">{l.stages[s.current]}</span>
          </div>
        )
      },
    },
    {
      key: 'globalSla',
      header: l.colGlobalSla,
      kind: 'text',
      render: (x) => {
        const g = (slaById.get(x.id) ?? loteSla(x, sla, now)).global
        return <SlaBadge percent={g.percent} paused={g.paused} />
      },
    },
    { key: 'arrival', header: l.colArrival, kind: 'date', render: (x) => formatDate(dateOnly(x.arrivalDate)) },
    {
      key: 'responsible',
      header: l.colResponsible,
      kind: 'text',
      render: (x) => {
        const r = currentResponsible(x)
        return (
          <div className="flex min-w-52 items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block font-medium">{r ? personName(r.userId, r.userName) : '—'}</span>
              {r && <span className="block text-xs text-subtle">{fill(l.since, { date: formatDateTime(new Date(r.from)) })}</span>}
            </div>
            <Tooltip content={l.history}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={fill(l.historyOf, { code: x.code })}
                onClick={() => setDialog({ kind: 'history', lote: x })}
              >
                <History aria-hidden />
              </Button>
            </Tooltip>
          </div>
        )
      },
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(l.rowActions, { code: x.code })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', lote: x })}>
              {l.edit}
            </MenuItem>
            <MenuItem icon={<UserRoundPen aria-hidden />} onSelect={() => setDialog({ kind: 'responsible', lote: x })}>
              {l.changeResponsible}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((col): col is Column<Lote> => col !== false)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput className="w-full max-w-sm" label={l.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {l.new}
          </Button>
        )}
      </div>

      <div ref={listRef}>
        <Table columns={columns} rows={rows} rowKey={(x) => x.id} empty={l.empty} onRowClick={(x) => onOpen(x.id)} />
      </div>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <LoteFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <LoteFormDialog key={dialog.lote.id} lote={live(dialog.lote)} onDone={close} />}
        {dialog?.kind === 'responsible' && (
          <ResponsibleDialog key={dialog.lote.id} lote={live(dialog.lote)} onDone={close} />
        )}
        {dialog?.kind === 'history' && <ResponsibleHistoryDialog key={dialog.lote.id} lote={live(dialog.lote)} />}
      </Dialog>
    </div>
  )
}
