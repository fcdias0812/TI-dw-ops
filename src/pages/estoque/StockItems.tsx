import { ArrowRightLeft, Bookmark, BookmarkX, Download, History, LogOut, MoreHorizontal, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { ALL, DateRangeFilter, FilterBar, FilterSelect } from '../../components/ui/Filters'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { Pagination } from '../../components/ui/Pagination'
import { ScanField } from '../../components/ui/ScanField'
import { SearchInput } from '../../components/ui/SearchInput'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { StatCard } from '../../components/ui/StatCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { GRADES, type Grade } from '../../config/processing'
import { STOCK_DESTINATIONS, STOCK_STATUSES, STOCK_STATUS_TONE, type StockDestination, type StockStatus } from '../../config/stock'
import { useCargos } from '../../data/cargos-context'
import { normCode } from '../../data/device-lookup'
import { useDevices } from '../../data/devices-context'
import { useEstoque, type StockItem } from '../../data/estoque-context'
import { dateOnly } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { todayISO } from '../../lib/dates'
import { fill } from '../../lib/fill'
import { pageOf, sortRows, type PageSize, type SortState } from '../../lib/list'
import { downloadXlsx } from '../../lib/xlsx-fill'
import { buildXlsx, type XlsxCell } from '../../lib/xlsx-write'
import { ExitDialog, HistoryDialog, ManualEntryDialog, MoveDialog, ReserveDialog, UnreserveDialog } from './StockDialogs'
import { isIn, nameOf } from './stock-format'

/** Sem valor no filtro (ex.: item sem marca, sem pallet, sem grade). */
const EMPTY = '__empty__'

type FilterKey = 'type' | 'brand' | 'model' | 'grade' | 'status' | 'destination' | 'pallet' | 'client' | 'origin'

const NO_FILTERS: Record<FilterKey, string> = {
  type: ALL,
  brand: ALL,
  model: ALL,
  grade: ALL,
  status: ALL,
  destination: ALL,
  pallet: ALL,
  client: ALL,
  origin: ALL,
}

type View = 'items' | 'grouped'

type DialogState =
  | { kind: 'create' }
  | {
      kind: 'edit' | 'move' | 'reserve' | 'unreserve' | 'exit' | 'history'
      key: string
    }
  | null

/** Linha da visão "Por tipo e modelo": unidades em cada situação. */
interface GroupRow {
  key: string
  type: string
  brand: string
  model: string
  estoque: number
  reservado: number
  saiu: number
}

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Operação › Estoque › Ativos de TI: tudo o que está (ou esteve) no estoque, com resumo, busca, bip e filtros. */
export function StockItems({ editable }: { editable: boolean }) {
  const { t, lang, formatDate, formatDateTime, formatNumber } = useI18n()
  const { user } = useAuth()
  const { can } = useCargos()
  const { typeName } = useDevices()
  const { items, pallets } = useEstoque()
  const s = t.stock
  const canExit = editable && can(user?.role, 'stockExit')

  const [view, setView] = useState<View>('items')
  const [query, setQuery] = useState('')
  const [scan, setScan] = useState('')
  const [scanError, setScanError] = useState<string>()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [range, setRange] = useState({ from: '', to: '' })
  const [sort, setSort] = useState<SortState | null>({
    key: 'entry',
    dir: 'desc',
  })
  const [groupSort, setGroupSort] = useState<SortState | null>({
    key: 'estoque',
    dir: 'desc',
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<PageSize>(10)
  const [dialog, setDialog] = useState<DialogState>(null)

  const palletCode = (id?: string) => (id ? (pallets.find((p) => p.id === id)?.code ?? '') : '')

  // valor de cada coluna filtrável, para a lista e para as opções
  const valueOf: Record<FilterKey, (i: StockItem) => string> = {
    type: (i) => i.type,
    brand: (i) => i.brand,
    model: (i) => i.model,
    grade: (i) => i.grade ?? '',
    status: (i) => i.status,
    destination: (i) => i.destination ?? '',
    pallet: (i) => i.palletId ?? '',
    client: (i) => i.client,
    origin: (i) => i.source,
  }
  const labelOf: Record<FilterKey, (v: string) => string> = {
    type: typeName,
    brand: (v) => v,
    model: (v) => v,
    grade: (v) => v,
    status: (v) => s.statuses[v as StockStatus] ?? v,
    destination: (v) => s.destinations[v as StockDestination] ?? v,
    pallet: palletCode,
    client: (v) => v,
    origin: (v) => s.origins[v as StockItem['source']] ?? v,
  }
  const emptyLabel: Partial<Record<FilterKey, string>> = {
    grade: s.noGrade,
    pallet: s.noPallet,
  }

  function options(key: FilterKey) {
    const values = Array.from(new Set(items.map(valueOf[key])))
    const order = (v: string) =>
      key === 'grade'
        ? GRADES.indexOf(v as Grade)
        : key === 'status'
          ? STOCK_STATUSES.indexOf(v as StockStatus)
          : key === 'destination'
            ? STOCK_DESTINATIONS.indexOf(v as StockDestination)
            : 0
    const list = values
      .filter((v) => v !== '')
      .map((v) => ({ value: v, label: labelOf[key](v) }))
      .sort((a, b) => order(a.value) - order(b.value) || a.label.localeCompare(b.label, lang, { numeric: true }))
    // situação e destino: sem item vazio (o destino vazio é de quem não saiu)
    const withEmpty = key !== 'status' && key !== 'destination' && key !== 'origin' && values.includes('')
    return withEmpty ? [...list, { value: EMPTY, label: emptyLabel[key] ?? s.noValue }] : list
  }

  const q = plain(query.trim())
  const filtered = items.filter((i) => {
    if (q && ![i.serial, i.brand, i.model, i.lotCode, i.client, typeName(i.type)].some((v) => plain(v).includes(q))) return false
    for (const key of Object.keys(filters) as FilterKey[]) {
      const want = filters[key]
      if (want === ALL) continue
      const v = valueOf[key](i)
      if (want === EMPTY ? v !== '' : v !== want) return false
    }
    if (range.from && i.entryDate < range.from) return false
    if (range.to && i.entryDate > range.to) return false
    return true
  })

  // resumo (unidades) do que a lista está mostrando
  const units = (pred: (i: StockItem) => boolean) => filtered.filter(pred).reduce((n, i) => n + i.quantity, 0)
  const summary = {
    inStock: units((i) => i.status === 'estoque'),
    reserved: units((i) => i.status === 'reservado'),
    noPallet: units((i) => isIn(i) && !i.palletId),
    out: units((i) => i.status === 'saiu'),
  }

  const close = () => setDialog(null)
  const live = (key: string) => items.find((i) => i.key === key)
  const dialogItem = dialog && dialog.kind !== 'create' ? live(dialog.key) : undefined

  const allColumns: (Column<StockItem> | false)[] = [
    {
      key: 'serial',
      header: s.colSerial,
      kind: 'code',
      render: (i) =>
        i.serial ? (
          <RowLink label={fill(s.historyOf, { item: i.serial })} onClick={() => setDialog({ kind: 'history', key: i.key })}>
            <span className="whitespace-nowrap">{i.serial}</span>
          </RowLink>
        ) : (
          <span className="font-sans text-sm">—</span>
        ),
      sortValue: (i) => i.serial,
    },
    {
      key: 'type',
      header: s.colType,
      kind: 'text',
      render: (i) => <span className="whitespace-nowrap">{typeName(i.type)}</span>,
      sortValue: (i) => typeName(i.type),
    },
    {
      key: 'brand',
      header: s.colBrand,
      kind: 'text',
      render: (i) => i.brand || '—',
      sortValue: (i) => i.brand,
    },
    {
      key: 'model',
      header: s.colModel,
      kind: 'text',
      render: (i) => <span className="block min-w-28">{i.model || '—'}</span>,
      sortValue: (i) => i.model,
    },
    {
      key: 'grade',
      header: s.colGrade,
      kind: 'text',
      render: (i) =>
        i.grade ? <span className="font-semibold whitespace-nowrap">{i.grade}</span> : <span className="text-subtle">—</span>,
      sortValue: (i) => (i.grade ? GRADES.indexOf(i.grade) : ''),
    },
    {
      key: 'quantity',
      header: s.colQuantity,
      kind: 'number',
      render: (i) => formatNumber(i.quantity),
      sortValue: (i) => i.quantity,
    },
    {
      key: 'status',
      header: s.colStatus,
      kind: 'status',
      render: (i) => (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge tone={STOCK_STATUS_TONE[i.status]} label={s.statuses[i.status]} />
          {i.status === 'saiu' && i.destination && (
            <span className="text-xs whitespace-nowrap text-subtle">{s.destinations[i.destination]}</span>
          )}
        </span>
      ),
      sortValue: (i) => STOCK_STATUSES.indexOf(i.status),
    },
    {
      key: 'pallet',
      header: s.colPallet,
      kind: 'code',
      render: (i) => (i.palletId ? palletCode(i.palletId) : <span className="font-sans text-sm text-subtle">—</span>),
      sortValue: (i) => palletCode(i.palletId),
    },
    {
      key: 'lot',
      header: s.colLot,
      kind: 'text',
      render: (i) => (
        <span className="block whitespace-nowrap">
          <span className="font-mono text-xs">{i.lotCode || '—'}</span>
          {i.source === 'manual' && <span className="block text-xs text-subtle">{s.origins.manual}</span>}
        </span>
      ),
      sortValue: (i) => i.lotCode,
    },
    {
      key: 'client',
      header: s.colClient,
      kind: 'text',
      render: (i) => <span className="block min-w-32">{i.client || '—'}</span>,
      sortValue: (i) => i.client,
    },
    {
      key: 'entry',
      header: s.colEntry,
      kind: 'date',
      render: (i) => (i.enteredAt ? formatDateTime(new Date(i.enteredAt)) : formatDate(dateOnly(i.entryDate))),
      sortValue: (i) => i.enteredAt ?? i.entryDate,
    },
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (i) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(s.rowActions, { item: nameOf(i, typeName) })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<History aria-hidden />} onSelect={() => setDialog({ kind: 'history', key: i.key })}>
              {s.history}
            </MenuItem>
            {editable && i.source === 'manual' && i.status === 'estoque' && (
              <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', key: i.key })}>
                {s.edit}
              </MenuItem>
            )}
            {editable && isIn(i) && (
              <MenuItem icon={<ArrowRightLeft aria-hidden />} onSelect={() => setDialog({ kind: 'move', key: i.key })}>
                {s.move}
              </MenuItem>
            )}
            {editable && i.status === 'estoque' && (
              <MenuItem icon={<Bookmark aria-hidden />} onSelect={() => setDialog({ kind: 'reserve', key: i.key })}>
                {s.reserve}
              </MenuItem>
            )}
            {editable && i.status === 'reservado' && (
              <MenuItem icon={<BookmarkX aria-hidden />} onSelect={() => setDialog({ kind: 'unreserve', key: i.key })}>
                {s.unreserve}
              </MenuItem>
            )}
            {canExit && isIn(i) && (
              <>
                <MenuSeparator />
                <MenuItem tone="danger" icon={<LogOut aria-hidden />} onSelect={() => setDialog({ kind: 'exit', key: i.key })}>
                  {s.exit}
                </MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((c): c is Column<StockItem> => c !== false)

  // visão "Por tipo e modelo": soma as unidades por tipo + marca + modelo
  const groupMap = new Map<string, GroupRow>()
  for (const i of filtered) {
    const key = [i.type, i.brand.trim().toUpperCase(), i.model.trim().toUpperCase()].join('|')
    const row = groupMap.get(key) ?? {
      key,
      type: i.type,
      brand: i.brand,
      model: i.model,
      estoque: 0,
      reservado: 0,
      saiu: 0,
    }
    row[i.status] += i.quantity
    groupMap.set(key, row)
  }
  const groups = [...groupMap.values()]
  const groupColumns: Column<GroupRow>[] = [
    {
      key: 'type',
      header: s.colType,
      kind: 'text',
      render: (r) => <span className="whitespace-nowrap">{typeName(r.type)}</span>,
      sortValue: (r) => typeName(r.type),
    },
    {
      key: 'brand',
      header: s.colBrand,
      kind: 'text',
      render: (r) => r.brand || '—',
      sortValue: (r) => r.brand,
    },
    {
      key: 'model',
      header: s.colModel,
      kind: 'text',
      render: (r) => <span className="block min-w-28">{r.model || '—'}</span>,
      sortValue: (r) => r.model,
    },
    {
      key: 'estoque',
      header: s.colInStock,
      kind: 'number',
      render: (r) => formatNumber(r.estoque),
      sortValue: (r) => r.estoque,
    },
    {
      key: 'reservado',
      header: s.colReserved,
      kind: 'number',
      render: (r) => formatNumber(r.reservado),
      sortValue: (r) => r.reservado,
    },
    {
      key: 'saiu',
      header: s.colOut,
      kind: 'number',
      render: (r) => formatNumber(r.saiu),
      sortValue: (r) => r.saiu,
    },
  ]

  const sorted = sortRows(filtered, columns, sort, lang)
  const sortedGroups = sortRows(groups, groupColumns, groupSort, lang)
  const total = view === 'items' ? sorted.length : sortedGroups.length
  const pagedItems = pageOf(sorted, page, pageSize)
  const pagedGroups = pageOf(sortedGroups, page, pageSize)
  const filtersOn = Object.values(filters).some((v) => v !== ALL) || !!range.from || !!range.to

  function setFilter(key: FilterKey, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  // bipar: acha o item pelo serial e mostra só ele na lista
  function handleScan() {
    const code = normCode(scan)
    if (!code) {
      setScanError(s.scanEmpty)
      return
    }
    const found = items.filter((i) => normCode(i.serial) === code)
    if (found.length === 0) {
      setScanError(fill(s.scanNotFound, { code: scan.trim() }))
      return
    }
    setScanError(undefined)
    setQuery(found[0].serial)
    setFilters(NO_FILTERS)
    setRange({ from: '', to: '' })
    setView('items')
    setPage(1)
    setScan('')
  }

  // Excel da lista como está (busca, filtros e ordem); informação vazia sai como "-"
  function exportExcel() {
    const dash = (v: string) => v.trim() || '-'
    let headers: string[]
    let rows: XlsxCell[][]
    if (view === 'items') {
      headers = [
        s.colSerial,
        s.colType,
        s.colBrand,
        s.colModel,
        s.colGrade,
        s.colQuantity,
        s.colStatus,
        s.colDestination,
        s.colPallet,
        s.colLot,
        s.colClient,
        s.colOrigin,
        s.colEntry,
        s.colExit,
        s.colNote,
      ]
      rows = sorted.map((i) => [
        dash(i.serial),
        dash(typeName(i.type)),
        dash(i.brand),
        dash(i.model),
        dash(i.grade ?? ''),
        i.quantity,
        s.statuses[i.status],
        dash(i.destination ? s.destinations[i.destination] : ''),
        dash(palletCode(i.palletId)),
        dash(i.lotCode),
        dash(i.client),
        s.origins[i.source],
        i.enteredAt ? formatDateTime(new Date(i.enteredAt)) : formatDate(dateOnly(i.entryDate)),
        dash(i.exitAt ? formatDateTime(new Date(i.exitAt)) : ''),
        dash(i.note ?? ''),
      ])
    } else {
      headers = [s.colType, s.colBrand, s.colModel, s.colInStock, s.colReserved, s.colOut]
      rows = sortedGroups.map((r) => [dash(typeName(r.type)), dash(r.brand), dash(r.model), r.estoque, r.reservado, r.saiu])
    }
    downloadXlsx(buildXlsx(s.exportSheet, headers, rows), fill(s.exportFile, { date: todayISO() }))
  }

  const filterLabels: Record<FilterKey, string> = {
    type: s.colType,
    brand: s.colBrand,
    model: s.colModel,
    grade: s.colGrade,
    status: s.colStatus,
    destination: s.colDestination,
    pallet: s.colPallet,
    client: s.colClient,
    origin: s.colOrigin,
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={s.summary.inStock} value={formatNumber(summary.inStock)} tone="success" />
          <StatCard label={s.summary.reserved} value={formatNumber(summary.reserved)} tone="info" />
          <StatCard label={s.summary.noPallet} value={formatNumber(summary.noPallet)} tone={summary.noPallet > 0 ? 'warning' : 'neutral'} />
          <StatCard label={s.summary.out} value={formatNumber(summary.out)} tone="neutral" />
        </div>
        <p className="text-xs text-subtle">{s.summaryHint}</p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:max-w-md">
          <ScanField
            label={s.scanLabel}
            value={scan}
            onValueChange={(v) => {
              setScan(v)
              setScanError(undefined)
            }}
            buttonLabel={s.scanButton}
            onSubmit={handleScan}
            error={scanError}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={exportExcel}>
            {s.export}
          </Button>
          {editable && (
            <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
              {s.new}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          className="w-full sm:max-w-sm"
          label={s.search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
        <SegmentedControl
          label={s.viewLabel}
          value={view}
          onChange={(v) => {
            setView(v)
            setPage(1)
          }}
          options={[
            { value: 'items', label: s.views.items },
            { value: 'grouped', label: s.views.grouped },
          ]}
        />
      </div>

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
          label={s.colEntry}
          from={range.from}
          to={range.to}
          onChange={(from, to) => {
            setRange({ from, to })
            setPage(1)
          }}
        />
      </FilterBar>

      {view === 'items' ? (
        <Table
          columns={columns}
          rows={pagedItems.rows}
          rowKey={(i) => i.key}
          onRowClick={(i) => setDialog({ kind: 'history', key: i.key })}
          empty={items.length === 0 ? s.empty : t.table.empty}
          sort={sort}
          onSortChange={(v) => {
            setSort(v)
            setPage(1)
          }}
        />
      ) : (
        <Table
          columns={groupColumns}
          rows={pagedGroups.rows}
          rowKey={(r) => r.key}
          empty={items.length === 0 ? s.empty : t.table.empty}
          sort={groupSort}
          onSortChange={(v) => {
            setGroupSort(v)
            setPage(1)
          }}
        />
      )}
      <Pagination
        total={total}
        page={view === 'items' ? pagedItems.current : pagedGroups.current}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <ManualEntryDialog onDone={close} />}
        {dialogItem && dialog?.kind === 'edit' && <ManualEntryDialog key={dialogItem.key} item={dialogItem} onDone={close} />}
        {dialogItem && dialog?.kind === 'move' && <MoveDialog key={dialogItem.key} item={dialogItem} onDone={close} />}
        {dialogItem && dialog?.kind === 'reserve' && <ReserveDialog key={dialogItem.key} item={dialogItem} onDone={close} />}
        {dialogItem && dialog?.kind === 'unreserve' && <UnreserveDialog key={dialogItem.key} item={dialogItem} onDone={close} />}
        {dialogItem && dialog?.kind === 'exit' && <ExitDialog key={dialogItem.key} item={dialogItem} onDone={close} />}
        {dialogItem && dialog?.kind === 'history' && <HistoryDialog key={dialogItem.key} item={dialogItem} />}
      </Dialog>
    </div>
  )
}
