import { useState } from 'react'
import { ALL, DateRangeFilter, FilterBar, FilterSelect } from '../../components/ui/Filters'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { DEVICE_FLAGS, FLAG_TONE, type DeviceFlag } from '../../config/devices'
import { normCode } from '../../data/device-lookup'
import type { Equipamento } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { pageOf, sortRows, type PageSize, type SortState } from '../../lib/list'
import { todayISO } from '../../lib/dates'

/** Sem valor no filtro (ex.: equipamento sem marca). */
const EMPTY = '__empty__'

type FilterKey = 'category' | 'marca' | 'modelo' | 'flag' | 'user'

const NO_FILTERS: Record<FilterKey, string> = { category: ALL, marca: ALL, modelo: ALL, flag: ALL, user: ALL }

interface EquipamentosListProps {
  equipamentos: Equipamento[]
  /** Abre o equipamento para corrigir (só para quem pode editar). */
  onOpen?: (equipamento: Equipamento) => void
}

/** Lista dos equipamentos conferidos no lote: busca, filtros por coluna, ordenação e páginas. */
export function EquipamentosList({ equipamentos, onOpen }: EquipamentosListProps) {
  const { t, lang, formatDateTime } = useI18n()
  const l = t.lotes
  const d = t.devices

  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [range, setRange] = useState({ from: '', to: '' })
  const [sort, setSort] = useState<SortState | null>({ key: 'createdAt', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<PageSize>(10)

  // valor de cada coluna filtrável, para a lista e para as opções
  const valueOf: Record<FilterKey, (e: Equipamento) => string> = {
    category: (e) => e.category,
    marca: (e) => e.info.marca ?? '',
    modelo: (e) => e.info.modelo ?? '',
    flag: (e) => e.flag ?? '',
    user: (e) => e.userName,
  }
  const labelOf: Record<FilterKey, (v: string) => string> = {
    category: (v) => d.categories[v as keyof typeof d.categories] ?? v,
    marca: (v) => v,
    modelo: (v) => v,
    flag: (v) => d.flags[v as DeviceFlag] ?? v,
    user: (v) => v,
  }

  function options(key: FilterKey) {
    const values = Array.from(new Set(equipamentos.map(valueOf[key])))
    const list = values
      .filter((v) => v !== '')
      .map((v) => ({ value: v, label: labelOf[key](v) }))
      .sort((a, b) =>
        key === 'flag'
          ? DEVICE_FLAGS.indexOf(a.value as DeviceFlag) - DEVICE_FLAGS.indexOf(b.value as DeviceFlag)
          : a.label.localeCompare(b.label, lang),
      )
    return values.includes('') ? [...list, { value: EMPTY, label: l.noValue }] : list
  }

  const columns: Column<Equipamento>[] = [
    {
      key: 'serial',
      header: d.fields.serial,
      kind: 'code',
      render: (e) =>
        onOpen ? (
          <RowLink label={fill(l.editDevice, { serial: e.info.serial ?? '' })} onClick={() => onOpen(e)}>
            {e.info.serial ?? '—'}
          </RowLink>
        ) : (
          (e.info.serial ?? '—')
        ),
      sortValue: (e) => e.info.serial ?? '',
    },
    {
      key: 'imei',
      header: d.fields.imei,
      kind: 'code',
      // sem IMEI: o traço na fonte normal, igual às outras colunas
      render: (e) => e.info.imei ?? <span className="font-sans text-sm">—</span>,
      sortValue: (e) => e.info.imei ?? '',
    },
    {
      key: 'patrimonio',
      header: d.fields.patrimonio,
      kind: 'text',
      render: (e) => e.info.patrimonio ?? '—',
      sortValue: (e) => e.info.patrimonio ?? '',
    },
    {
      key: 'category',
      header: d.category,
      kind: 'text',
      render: (e) => (
        <span className="whitespace-nowrap">
          {d.categories[e.category]}
          {e.info.oQueE && <span className="block text-xs text-subtle">{e.info.oQueE}</span>}
        </span>
      ),
      sortValue: (e) => d.categories[e.category],
    },
    { key: 'marca', header: d.fields.marca, kind: 'text', render: (e) => e.info.marca ?? '—', sortValue: (e) => e.info.marca ?? '' },
    { key: 'modelo', header: d.fields.modelo, kind: 'text', render: (e) => e.info.modelo ?? '—', sortValue: (e) => e.info.modelo ?? '' },
    {
      key: 'flag',
      header: l.colSituation,
      kind: 'status',
      render: (e) => (e.flag ? <StatusBadge tone={FLAG_TONE[e.flag]} label={d.flags[e.flag]} /> : <span className="text-subtle">—</span>),
      sortValue: (e) => (e.flag ? DEVICE_FLAGS.indexOf(e.flag) : ''),
    },
    {
      key: 'createdAt',
      header: l.colCheckedAt,
      kind: 'date',
      render: (e) => formatDateTime(new Date(e.createdAt)),
      sortValue: (e) => e.createdAt,
    },
    {
      key: 'user',
      header: l.colCheckedBy,
      kind: 'text',
      render: (e) => <span className="whitespace-nowrap">{e.userName}</span>,
      sortValue: (e) => e.userName,
    },
  ]

  const q = normCode(query)
  const filtered = equipamentos.filter((e) => {
    if (q && ![e.info.serial, e.info.imei, e.info.patrimonio].some((v) => normCode(v).includes(q))) return false
    for (const key of Object.keys(filters) as FilterKey[]) {
      const want = filters[key]
      if (want === ALL) continue
      const v = valueOf[key](e)
      if (want === EMPTY ? v !== '' : v !== want) return false
    }
    if (range.from || range.to) {
      const day = todayISO(new Date(e.createdAt))
      if (range.from && day < range.from) return false
      if (range.to && day > range.to) return false
    }
    return true
  })

  const sorted = sortRows(filtered, columns, sort, lang)
  const paged = pageOf(sorted, page, pageSize)
  const filtersOn = Object.values(filters).some((v) => v !== ALL) || !!range.from || !!range.to

  // qualquer mudança na busca ou nos filtros volta para a primeira página
  function setFilter(key: FilterKey, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const filterLabels: Record<FilterKey, string> = {
    category: d.category,
    marca: d.fields.marca,
    modelo: d.fields.modelo,
    flag: l.colSituation,
    user: l.colCheckedBy,
  }

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        className="w-full sm:max-w-sm"
        label={l.searchDevices}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setPage(1)
        }}
      />
      <FilterBar
        active={filtersOn}
        onClear={() => {
          setFilters(NO_FILTERS)
          setRange({ from: '', to: '' })
          setPage(1)
        }}
      >
        {(Object.keys(filterLabels) as FilterKey[]).map((key) => (
          <FilterSelect
            key={key}
            label={filterLabels[key]}
            value={filters[key]}
            onChange={(v) => setFilter(key, v)}
            options={options(key)}
          />
        ))}
        <DateRangeFilter
          label={l.colCheckedAt}
          from={range.from}
          to={range.to}
          onChange={(from, to) => {
            setRange({ from, to })
            setPage(1)
          }}
        />
      </FilterBar>
      <Table
        columns={columns}
        rows={paged.rows}
        rowKey={(e) => e.id}
        onRowClick={onOpen}
        empty={equipamentos.length === 0 ? l.devicesEmpty : t.table.empty}
        sort={sort}
        onSortChange={(s) => {
          setSort(s)
          setPage(1)
        }}
      />
      <Pagination
        total={sorted.length}
        page={paged.current}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />
    </div>
  )
}
