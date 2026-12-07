import { useMemo } from 'react'
import { BarList } from '../../components/ui/BarList'
import { Card, CardHeader } from '../../components/ui/Card'
import { SlaBadge } from '../../components/ui/SlaBadge'
import { StatCard } from '../../components/ui/StatCard'
import { Table, type Column } from '../../components/ui/Table'
import { useClientes } from '../../data/clientes-context'
import { useLotes, type Lote } from '../../data/lotes-context'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import type { LoteSla } from '../../lib/lote-sla'
import { LotCode, PeriodFilters } from './common'
import { useDashboard, useDuration } from './dashboard'
import { finishedSummary, stageAverages } from './metrics'

/** Produção: tempo médio por etapa, tempo total dos lotes e quantos terminaram no período. */
export function ProducaoTab() {
  const { t, formatNumber, formatDateTime } = useI18n()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const sla = useSla()
  const { now, period } = useDashboard()
  const duration = useDuration()
  const d = t.dashboard

  const averages = useMemo(() => stageAverages(lotes, sla, now, period), [lotes, sla, now, period])
  const finished = useMemo(() => finishedSummary(lotes, sla, now, period), [lotes, sla, now, period])
  const onTimePercent = finished.withTarget ? (finished.onTime / finished.withTarget) * 100 : undefined

  const columns: Column<{ lote: Lote; sla: LoteSla }>[] = [
    { key: 'code', header: d.colLote, kind: 'code', render: (r) => <LotCode lote={r.lote} /> },
    { key: 'client', header: d.colClient, render: (r) => clientes.find((c) => c.id === r.lote.clienteId)?.name ?? '—' },
    { key: 'finished', header: d.colFinishedAt, kind: 'date', render: (r) => formatDateTime(new Date(r.lote.finishedAt!)) },
    { key: 'total', header: d.colTotalTime, kind: 'number', render: (r) => duration(r.sla.global.minutes) },
    { key: 'sla', header: d.colGlobalSla, kind: 'status', render: (r) => <SlaBadge percent={r.sla.global.percent} /> },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PeriodFilters />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label={d.finishedCount} value={formatNumber(finished.rows.length)} tone="info" />
        <StatCard
          label={d.onTime}
          value={onTimePercent === undefined ? '—' : `${formatNumber(Math.round(onTimePercent))}%`}
          tone="info"
        />
        <StatCard label={d.avgLotTime} value={duration(finished.avgMinutes)} />
        <StatCard label={d.fastestLot} value={duration(finished.minMinutes)} />
        <StatCard label={d.slowestLot} value={duration(finished.maxMinutes)} />
      </div>

      <Card>
        <CardHeader title={d.stageAvgTitle} description={d.stageAvgDescription} />
        <div className="p-5">
          <BarList
            label={d.stageAvgTitle}
            empty={d.noFinishedStages}
            targetLabel={d.targetLegend}
            items={averages.map((a) => ({
              id: a.stage,
              label: t.lotes.stages[a.stage],
              description: a.count === 1 ? d.basedOnOne : fill(d.basedOn, { count: formatNumber(a.count) }),
              value: a.avgMinutes,
              valueLabel: duration(a.avgMinutes),
              target: a.target,
              extra: a.target ? <SlaBadge percent={(a.avgMinutes / a.target) * 100} /> : undefined,
            }))}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title={d.finishedTitle} description={d.finishedDescription} />
        <div className="p-5">
          <Table columns={columns} rows={finished.rows} rowKey={(r) => r.lote.id} empty={d.noFinished} />
        </div>
      </Card>
    </div>
  )
}
