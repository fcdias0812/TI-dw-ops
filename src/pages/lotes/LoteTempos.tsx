import { Alert } from '../../components/ui/Alert'
import { Card, CardHeader } from '../../components/ui/Card'
import { SlaBadge } from '../../components/ui/SlaBadge'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { SLA_PAUSE_STAGE } from '../../config/processing'
import { stagePeriods, type Lote, type StagePeriod } from '../../data/lotes-context'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { loteSla, type StageTime } from '../../lib/lote-sla'
import { useNow } from '../../lib/use-now'
import { formatDuration } from '../sla/describe'

/**
 * Aba Informações do lote: tempo útil de cada etapa com o SLA (% da meta) e o
 * histórico de etapas (quem mudou e o motivo de quando voltou).
 */
export function LoteTempos({ lote }: { lote: Lote }) {
  const { t, formatDateTime, formatNumber } = useI18n()
  const sla = useSla()
  const now = useNow()
  const l = t.lotes
  const times = loteSla(lote, sla, now)
  const text = (m: number) => formatDuration(m, t, { formatNumber })
  const dur = (m: number) => <span className="whitespace-nowrap">{text(m)}</span>
  const when = (iso?: string) => (iso ? formatDateTime(new Date(iso)) : '—')

  const stageColumns: Column<StageTime>[] = [
    {
      key: 'stage',
      header: l.colStage,
      kind: 'text',
      render: (s) => <span className="block min-w-36 font-medium">{l.stages[s.stage]}</span>,
    },
    { key: 'time', header: l.colTime, kind: 'number', render: (s) => (s.firstFrom ? dur(s.minutes) : '—') },
    { key: 'target', header: l.colTarget, kind: 'number', render: (s) => (s.target !== undefined ? dur(s.target) : '—') },
    {
      key: 'sla',
      header: l.colSla,
      kind: 'text',
      render: (s) =>
        s.stage === SLA_PAUSE_STAGE ? s.current ? <SlaBadge paused /> : '—' : s.firstFrom ? <SlaBadge percent={s.percent} /> : '—',
    },
    { key: 'start', header: l.colStart, kind: 'date', render: (s) => when(s.firstFrom) },
    {
      key: 'end',
      header: l.colEnd,
      kind: 'date',
      render: (s) => (s.current ? <StatusBadge tone="info" label={l.inProgress} /> : when(s.firstFrom && (s.lastTo ?? lote.finishedAt))),
    },
  ]

  const periods = [...stagePeriods(lote)].reverse()
  const historyColumns: Column<StagePeriod>[] = [
    {
      key: 'stage',
      header: l.colStage,
      kind: 'text',
      render: (p) => <span className="block min-w-36 font-medium">{l.stages[p.stage]}</span>,
    },
    { key: 'entered', header: l.colEntered, kind: 'date', render: (p) => when(p.from) },
    {
      key: 'left',
      header: l.colLeft,
      kind: 'date',
      render: (p) => (p.to ? when(p.to) : lote.finishedAt ? when(lote.finishedAt) : <StatusBadge tone="info" label={l.current} />),
    },
    { key: 'by', header: l.colMovedBy, kind: 'text', render: (p) => p.byName ?? <span className="text-subtle">{l.byRegistration}</span> },
    {
      key: 'note',
      header: l.colNote,
      kind: 'text',
      render: (p) => (p.note ? <span className="block min-w-48 whitespace-pre-wrap">{p.note}</span> : '—'),
    },
  ]

  const g = times.global
  return (
    <>
      <Card>
        <CardHeader title={l.stageTimeTitle} description={l.stageTimeDescription} />
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-medium text-ink">{l.globalSla}</span>
            <SlaBadge percent={g.percent} paused={g.paused} />
            <span className="text-sm text-muted">
              {g.target !== undefined
                ? fill(l.globalTimeOf, { time: text(g.minutes), target: text(g.target) })
                : fill(l.globalTime, { time: text(g.minutes) })}
            </span>
          </div>
          {g.paused && <Alert tone="info">{l.pausedNote}</Alert>}
          <Table columns={stageColumns} rows={times.stages} rowKey={(s) => s.stage} empty="—" />
        </div>
      </Card>

      <Card>
        <CardHeader title={l.stageHistoryTitle} description={l.stageHistoryDescription} />
        <div className="p-5">
          <Table columns={historyColumns} rows={periods} rowKey={(p) => `${p.stage}-${p.from}`} empty="—" />
        </div>
      </Card>
    </>
  )
}
