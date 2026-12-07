import { useMemo, useState } from 'react'
import { BarList } from '../../components/ui/BarList'
import { Card, CardHeader } from '../../components/ui/Card'
import { SlaBadge } from '../../components/ui/SlaBadge'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Stopwatch } from '../../components/ui/Stopwatch'
import { Table, type Column } from '../../components/ui/Table'
import { SLA_PAUSE_STAGE, type ProcessingStage } from '../../config/processing'
import { useClientes } from '../../data/clientes-context'
import { currentResponsible, useLotes, type Lote } from '../../data/lotes-context'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { loteSla } from '../../lib/lote-sla'
import { BlockTitle, LotCode } from './common'
import { useDashboard, useDuration } from './dashboard'
import { lotsByStage, slaAlerts, stalledLots, whoHasWhat, type SlaAlert, type StalledLot } from './metrics'

/** Operação: o que está acontecendo agora (sem período). */
export function OperacaoTab() {
  const { t, formatNumber, formatDateTime } = useI18n()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const sla = useSla()
  const { now } = useDashboard()
  const duration = useDuration()
  const d = t.dashboard
  const [stage, setStage] = useState<ProcessingStage | null>(null)

  const clientName = (l: Lote) => clientes.find((c) => c.id === l.clienteId)?.name ?? '—'
  const byStage = useMemo(() => lotsByStage(lotes), [lotes])
  const alerts = useMemo(() => slaAlerts(lotes, sla, now), [lotes, sla, now])
  const stalled = useMemo(() => stalledLots(lotes, sla, now), [lotes, sla, now])
  const people = useMemo(() => whoHasWhat(lotes), [lotes])
  const selected = byStage.find((s) => s.stage === stage)

  const stageColumns: Column<Lote>[] = [
    { key: 'code', header: d.colLote, kind: 'code', render: (l) => <LotCode lote={l} /> },
    { key: 'client', header: d.colClient, render: clientName },
    { key: 'resp', header: d.colResponsible, render: (l) => currentResponsible(l)?.userName ?? '—' },
    {
      key: 'time',
      header: d.colTimeInStage,
      kind: 'number',
      render: (l) => duration(loteSla(l, sla, now).stage.minutes),
    },
    {
      key: 'sla',
      header: d.colStageSla,
      kind: 'status',
      render: (l) => {
        const s = loteSla(l, sla, now)
        return s.current === SLA_PAUSE_STAGE ? <SlaBadge paused /> : <SlaBadge percent={s.stage.percent} />
      },
    },
  ]

  /** Quanto falta para a meta mais apertada (etapa ou lote todo), ou há quanto passou. */
  function toTarget(a: SlaAlert) {
    const options = [
      a.sla.current !== SLA_PAUSE_STAGE && a.sla.stage.target !== undefined ? a.sla.stage.target - a.sla.stage.minutes : undefined,
      a.sla.global.target !== undefined ? a.sla.global.target - a.sla.global.minutes : undefined,
    ].filter((x): x is number => x !== undefined)
    if (options.length === 0) return '—'
    const left = Math.min(...options)
    return left >= 0 ? fill(d.timeLeft, { time: duration(left) }) : fill(d.timeOver, { time: duration(-left) })
  }

  const alertColumns: Column<SlaAlert>[] = [
    { key: 'code', header: d.colLote, kind: 'code', render: (a) => <LotCode lote={a.lote} /> },
    { key: 'client', header: d.colClient, render: (a) => clientName(a.lote) },
    { key: 'stage', header: d.colStage, render: (a) => t.lotes.stages[a.sla.current] },
    {
      key: 'stageSla',
      header: d.colStageSla,
      kind: 'status',
      render: (a) => (a.sla.current === SLA_PAUSE_STAGE ? <SlaBadge paused /> : <SlaBadge percent={a.sla.stage.percent} />),
    },
    { key: 'globalSla', header: d.colGlobalSla, kind: 'status', render: (a) => <SlaBadge percent={a.sla.global.percent} paused={a.sla.global.paused} /> },
    { key: 'left', header: d.colToTarget, render: (a) => <span className="whitespace-nowrap">{toTarget(a)}</span> },
  ]

  const stalledColumns: Column<StalledLot>[] = [
    { key: 'code', header: d.colLote, kind: 'code', render: (s) => <LotCode lote={s.lote} /> },
    { key: 'client', header: d.colClient, render: (s) => clientName(s.lote) },
    { key: 'stage', header: d.colStage, render: (s) => t.lotes.stages[loteSla(s.lote, sla, now).current] },
    { key: 'since', header: d.colLastMove, kind: 'date', render: (s) => formatDateTime(new Date(s.since)) },
    { key: 'idle', header: d.colIdle, kind: 'number', render: (s) => duration(s.idleMinutes) },
  ]
  const stalledWork = stalled.filter((s) => !s.waiting)
  const stalledWaiting = stalled.filter((s) => s.waiting)

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title={d.byStageTitle} description={d.byStageDescription} />
        <div className="flex flex-col gap-4 p-5">
          <BarList
            label={d.byStageTitle}
            empty={d.noActiveLots}
            onSelect={(id) => setStage((prev) => (prev === id ? null : (id as ProcessingStage)))}
            selectedId={stage}
            items={byStage.map((s) => ({
              id: s.stage,
              label: t.lotes.stages[s.stage],
              value: s.lotes.length,
              valueLabel: s.lotes.length === 1 ? d.lotsOne : fill(d.lots, { count: formatNumber(s.lotes.length) }),
            }))}
          />
          {selected && (
            <div className="flex flex-col gap-2">
              <BlockTitle>{fill(d.lotsInStage, { stage: t.lotes.stages[selected.stage] })}</BlockTitle>
              <Table columns={stageColumns} rows={selected.lotes} rowKey={(l) => l.id} empty={d.noLotsInStage} />
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={d.alertsTitle} description={d.alertsDescription} />
        <div className="p-5">
          <Table columns={alertColumns} rows={alerts} rowKey={(a) => a.lote.id} empty={d.noAlerts} />
        </div>
      </Card>

      <Card>
        <CardHeader title={d.stalledTitle} description={d.stalledDescription} />
        <div className="flex flex-col gap-5 p-5">
          <div className="flex flex-col gap-2">
            <BlockTitle>{d.stalledWork}</BlockTitle>
            <Table columns={stalledColumns} rows={stalledWork} rowKey={(s) => s.lote.id} empty={d.noStalled} />
          </div>
          <div className="flex flex-col gap-2">
            <BlockTitle>{fill(d.stalledWaiting, { stage: t.lotes.stages[SLA_PAUSE_STAGE] })}</BlockTitle>
            <Table columns={stalledColumns} rows={stalledWaiting} rowKey={(s) => s.lote.id} empty={d.noStalled} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={d.whoTitle} description={d.whoDescription} />
        <div className="p-5">
          {people.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-subtle">{d.noOneWorking}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {people.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{p.name}</span>
                    {p.running.length > 0 && (
                      <StatusBadge tone="info" label={p.running.length === 1 ? d.runningOne : fill(d.running, { count: formatNumber(p.running.length) })} />
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-muted">{d.responsibleFor}</span>
                    {p.lotes.length === 0 ? (
                      <span className="text-sm text-subtle">—</span>
                    ) : (
                      <ul className="flex flex-col gap-1">
                        {p.lotes.map((l) => (
                          <li key={l.id} className="flex flex-wrap items-center gap-x-2 text-sm text-ink">
                            <LotCode lote={l} />
                            <span className="text-subtle">· {t.lotes.stages[loteSla(l, sla, now).current]}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {p.running.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-muted">{d.workingNow}</span>
                      <ul className="flex flex-col gap-1">
                        {p.running.map((r) => (
                          <li key={`${r.lote.id}-${r.equipamento.id}`} className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink">
                            <span className="min-w-0">
                              <span className="font-mono text-xs">{r.equipamento.info.serial ?? r.equipamento.info.imei ?? '—'}</span>
                              <span className="text-subtle">
                                {' '}
                                · {r.lote.code} · {t.lotes.stages[r.stage]}
                              </span>
                            </span>
                            <Stopwatch since={r.from} label={d.workingNow} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  )
}
