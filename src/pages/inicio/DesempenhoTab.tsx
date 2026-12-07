import { useMemo, useState } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { BarList } from '../../components/ui/BarList'
import { Card, CardHeader } from '../../components/ui/Card'
import { ALL, FilterSelect } from '../../components/ui/Filters'
import { StatCard } from '../../components/ui/StatCard'
import { Table, type Column } from '../../components/ui/Table'
import { TIMED_STAGES } from '../../config/processing'
import { useCargos } from '../../data/cargos-context'
import { useClientes } from '../../data/clientes-context'
import { useLotes } from '../../data/lotes-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { formatElapsed } from '../../lib/elapsed'
import { fill } from '../../lib/fill'
import { sortRows, type SortState } from '../../lib/list'
import { LotCode, PeriodFilters } from './common'
import { useDashboard } from './dashboard'
import { byLot, byPerson, byStage, workItems, type LotWork, type PersonWork } from './metrics'

/**
 * Desempenho: tempo dos técnicos pelos cronômetros dos equipamentos, por etapa e por lote.
 * Quem tem a permissão especial "Ver o desempenho de todos" (Administração › Cargos;
 * o Administrador sempre tem) vê a equipe toda e escolhe a pessoa; os outros veem só o seu.
 */
export function DesempenhoTab() {
  const { t, lang, formatNumber } = useI18n()
  const { user } = useAuth()
  const { can } = useCargos()
  const { users } = useUsers()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const { period } = useDashboard()
  const d = t.dashboard
  const canAll = can(user?.role, 'teamPerformance')
  const [picked, setPicked] = useState(ALL)
  const [sort, setSort] = useState<SortState | null>({ key: 'name', dir: 'asc' })
  // sem a permissão, sempre a própria pessoa
  const person = canAll ? picked : (user?.id ?? '')

  const items = useMemo(() => workItems(lotes, period), [lotes, period])
  const mine = useMemo(() => (person === ALL ? items : items.filter((i) => i.userId === person)), [items, person])
  const team = useMemo(() => byPerson(items), [items])
  const stages = useMemo(() => byStage(mine), [mine])
  const lots = useMemo(() => byLot(mine), [mine])
  const devices = new Set(mine.map((i) => `${i.lote.id}|${i.equipamentoId}`)).size
  const totalMs = mine.reduce((n, i) => n + i.ms, 0)

  // pessoas para escolher: quem tem trabalho registrado e os usuários ativos
  const options = [
    ...new Map(
      [...team.map((p) => [p.id, p.name] as const), ...users.filter((u) => u.active).map((u) => [u.id, u.name] as const)],
    ).entries(),
  ]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, lang))

  const teamColumns: Column<PersonWork>[] = [
    { key: 'name', header: d.colTechnician, render: (p) => p.name, sortValue: (p) => p.name },
    { key: 'devices', header: d.colDevicesWorked, kind: 'number', render: (p) => formatNumber(p.devices), sortValue: (p) => p.devices },
    { key: 'total', header: d.colTotalTime, kind: 'number', render: (p) => formatElapsed(p.totalMs), sortValue: (p) => p.totalMs },
    ...TIMED_STAGES.map(
      (stage): Column<PersonWork> => ({
        key: stage,
        header: fill(d.colAvgIn, { stage: t.lotes.stages[stage] }),
        kind: 'number',
        render: (p) => {
          const s = p.stages.find((x) => x.stage === stage)
          return s ? formatElapsed(s.avgMs) : '—'
        },
        sortValue: (p) => p.stages.find((x) => x.stage === stage)?.avgMs ?? '',
      }),
    ),
  ]

  const lotColumns: Column<LotWork>[] = [
    { key: 'code', header: d.colLote, kind: 'code', render: (r) => <LotCode lote={r.lote} /> },
    { key: 'client', header: d.colClient, render: (r) => clientes.find((c) => c.id === r.lote.clienteId)?.name ?? '—' },
    { key: 'devices', header: d.colDevicesWorked, kind: 'number', render: (r) => formatNumber(r.devices) },
    { key: 'total', header: d.colTotalTime, kind: 'number', render: (r) => formatElapsed(r.totalMs) },
    { key: 'avg', header: d.colAvgPerDevice, kind: 'number', render: (r) => formatElapsed(r.totalMs / Math.max(1, r.devices)) },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PeriodFilters extraActive={canAll && picked !== ALL} onClearExtra={() => setPicked(ALL)}>
        {canAll && <FilterSelect label={d.colTechnician} value={picked} onChange={setPicked} options={options} />}
      </PeriodFilters>
      {!canAll && <Alert tone="info">{d.ownOnly}</Alert>}
      <p className="text-xs text-subtle">{d.performanceHint}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={d.devicesWorked} value={formatNumber(devices)} tone="info" />
        <StatCard label={d.totalTime} value={formatElapsed(totalMs)} />
        <StatCard label={d.avgPerDevice} value={devices ? formatElapsed(totalMs / devices) : '—'} />
      </div>

      {canAll && person === ALL && (
        <Card>
          <CardHeader title={d.teamTitle} description={d.teamDescription} />
          <div className="p-5">
            <Table
              columns={teamColumns}
              rows={sortRows(team, teamColumns, sort, lang)}
              rowKey={(p) => p.id}
              empty={d.noWork}
              sort={sort}
              onSortChange={setSort}
              onRowClick={(p) => setPicked(p.id)}
            />
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title={d.byStageWorkTitle} description={d.byStageWorkDescription} />
        <div className="p-5">
          <BarList
            label={d.byStageWorkTitle}
            empty={d.noWork}
            items={stages.map((s) => ({
              id: s.stage,
              label: t.lotes.stages[s.stage],
              description: s.devices === 1 ? d.devicesOne : fill(d.devices, { count: formatNumber(s.devices) }),
              value: s.avgMs,
              valueLabel: formatElapsed(s.avgMs),
            }))}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title={d.byLotWorkTitle} description={d.byLotWorkDescription} />
        <div className="p-5">
          <Table columns={lotColumns} rows={lots} rowKey={(r) => r.lote.id} empty={d.noWork} />
        </div>
      </Card>
    </div>
  )
}
