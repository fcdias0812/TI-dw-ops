import { useMemo, useState } from 'react'
import { Card, CardHeader } from '../../components/ui/Card'
import { Table, type Column } from '../../components/ui/Table'
import { useClientes } from '../../data/clientes-context'
import { useLotes } from '../../data/lotes-context'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { sortRows, type SortState } from '../../lib/list'
import { PeriodFilters } from './common'
import { useDashboard, useDuration } from './dashboard'
import { groupRows, type GroupRow } from './metrics'

interface NamedRow extends GroupRow {
  name: string
  category?: string
}

/** Clientes: volume, tempo e SLA por cliente e por categoria de cliente. */
export function ClientesTab() {
  const { t, lang, formatNumber } = useI18n()
  const { lotes } = useLotes()
  const { clientes, categoryLabel } = useClientes()
  const sla = useSla()
  const { now, period } = useDashboard()
  const duration = useDuration()
  const d = t.dashboard
  const [clientSort, setClientSort] = useState<SortState | null>({ key: 'name', dir: 'asc' })
  const [categorySort, setCategorySort] = useState<SortState | null>({ key: 'name', dir: 'asc' })

  const { byClient, byCategory } = useMemo(() => {
    const categoryOf = (clienteId: string) => clientes.find((c) => c.id === clienteId)?.categoryId ?? ''
    return {
      byClient: groupRows(lotes, (l) => l.clienteId, sla, now, period).map(
        (r): NamedRow => ({ ...r, name: clientes.find((c) => c.id === r.id)?.name ?? '—', category: categoryLabel(categoryOf(r.id)) }),
      ),
      byCategory: groupRows(lotes, (l) => categoryOf(l.clienteId), sla, now, period).map((r): NamedRow => ({ ...r, name: categoryLabel(r.id) })),
    }
  }, [lotes, clientes, sla, now, period, categoryLabel])

  const percent = (v?: number) => (v === undefined ? '—' : `${formatNumber(Math.round(v))}%`)
  const numbers: Column<NamedRow>[] = [
    { key: 'received', header: d.colReceived, kind: 'number', render: (r) => formatNumber(r.received), sortValue: (r) => r.received },
    { key: 'devices', header: d.colDevices, kind: 'number', render: (r) => formatNumber(r.devices), sortValue: (r) => r.devices },
    { key: 'active', header: d.colActive, kind: 'number', render: (r) => formatNumber(r.active), sortValue: (r) => r.active },
    { key: 'finished', header: d.colFinished, kind: 'number', render: (r) => formatNumber(r.finished), sortValue: (r) => r.finished },
    { key: 'avg', header: d.colAvgTime, kind: 'number', render: (r) => duration(r.avgMinutes), sortValue: (r) => r.avgMinutes ?? '' },
    { key: 'onTime', header: d.colOnTime, kind: 'number', render: (r) => percent(r.onTimePercent), sortValue: (r) => r.onTimePercent ?? '' },
  ]
  const clientColumns: Column<NamedRow>[] = [
    { key: 'name', header: d.colClient, render: (r) => r.name, sortValue: (r) => r.name },
    { key: 'category', header: d.colCategory, render: (r) => r.category ?? '—', sortValue: (r) => r.category ?? '' },
    ...numbers,
  ]
  const categoryColumns: Column<NamedRow>[] = [{ key: 'name', header: d.colCategory, render: (r) => r.name, sortValue: (r) => r.name }, ...numbers]

  return (
    <div className="flex flex-col gap-6">
      <PeriodFilters />
      <p className="text-xs text-subtle">{d.groupsHint}</p>

      <Card>
        <CardHeader title={d.byClientTitle} description={d.byClientDescription} />
        <div className="p-5">
          <Table
            columns={clientColumns}
            rows={sortRows(byClient, clientColumns, clientSort, lang)}
            rowKey={(r) => r.id}
            empty={d.noGroups}
            sort={clientSort}
            onSortChange={setClientSort}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title={d.byCategoryTitle} description={d.byCategoryDescription} />
        <div className="p-5">
          <Table
            columns={categoryColumns}
            rows={sortRows(byCategory, categoryColumns, categorySort, lang)}
            rowKey={(r) => r.id}
            empty={d.noGroups}
            sort={categorySort}
            onSortChange={setCategorySort}
          />
        </div>
      </Card>
    </div>
  )
}
