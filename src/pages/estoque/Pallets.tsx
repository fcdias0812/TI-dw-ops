import { History, MoreHorizontal, PackageMinus, Plus, Printer } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { ALL, DateRangeFilter, FilterBar, FilterSelect } from '../../components/ui/Filters'
import { ItemHeader } from '../../components/ui/ItemHeader'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../components/ui/Menu'
import { Pagination } from '../../components/ui/Pagination'
import { ScanField } from '../../components/ui/ScanField'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { GRADES } from '../../config/processing'
import { STOCK_STATUSES, STOCK_STATUS_TONE } from '../../config/stock'
import { normCode } from '../../data/device-lookup'
import { useDevices } from '../../data/devices-context'
import { useEstoque, type Pallet, type StockItem } from '../../data/estoque-context'
import { useI18n } from '../../i18n/context'
import { todayISO } from '../../lib/dates'
import { fill } from '../../lib/fill'
import { pageOf, sortRows, type PageSize, type SortState } from '../../lib/list'
import { PalletPrintDialog } from './PalletPrintDialog'
import { HistoryDialog } from './StockDialogs'
import { errorText, isIn, nameOf, palletFromScan, summarize, type SummaryLine } from './stock-format'

interface PalletRow {
  pallet: Pallet
  units: number
  lines: SummaryLine[]
}

/** Operação › Estoque › Pallets: lista dos pallets, ou a página de um pallet aberto. */
export function Pallets({
  editable,
  openId,
  onOpen,
  onClose,
  missingLink,
}: {
  editable: boolean
  /** Pallet aberto (null = lista). */
  openId: string | null
  onOpen: (id: string) => void
  onClose: () => void
  /** Código vindo do QR Code que não existe (aviso na lista). */
  missingLink?: string | null
}) {
  const { pallets } = useEstoque()
  const pallet = openId ? pallets.find((p) => p.id === openId) : undefined
  if (openId && pallet) return <PalletDetail pallet={pallet} editable={editable} onBack={onClose} />
  return <PalletList editable={editable} onOpen={onOpen} missingLink={openId ? null : missingLink} gone={!!openId && !pallet} />
}

function PalletList({
  editable,
  onOpen,
  missingLink,
  gone,
}: {
  editable: boolean
  onOpen: (id: string) => void
  missingLink?: string | null
  gone: boolean
}) {
  const { t, lang, formatDateTime, formatNumber } = useI18n()
  const { user } = useAuth()
  const { typeName } = useDevices()
  const { items, pallets, createPallet } = useEstoque()
  const s = t.stock
  const ps = s.pallets
  const [query, setQuery] = useState('')
  const [scan, setScan] = useState('')
  const [scanError, setScanError] = useState<string>()
  const [createdBy, setCreatedBy] = useState(ALL)
  const [range, setRange] = useState({ from: '', to: '' })
  const [sort, setSort] = useState<SortState | null>({ key: 'code', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<PageSize>(10)

  const rows: PalletRow[] = pallets.map((p) => {
    const inside = items.filter((i) => i.palletId === p.id && isIn(i))
    return { pallet: p, units: inside.reduce((n, i) => n + i.quantity, 0), lines: summarize(inside, typeName, lang) }
  })

  const q = query.trim().toUpperCase()
  const filtered = rows.filter((r) => {
    if (q && !r.pallet.code.toUpperCase().includes(q)) return false
    if (createdBy !== ALL && r.pallet.createdBy.name !== createdBy) return false
    const day = todayISO(new Date(r.pallet.createdAt))
    if (range.from && day < range.from) return false
    if (range.to && day > range.to) return false
    return true
  })

  const columns: Column<PalletRow>[] = [
    {
      key: 'code',
      header: ps.colCode,
      kind: 'code',
      render: (r) => (
        <RowLink label={fill(ps.open, { code: r.pallet.code })} onClick={() => onOpen(r.pallet.id)}>
          <span className="whitespace-nowrap">{r.pallet.code}</span>
        </RowLink>
      ),
      sortValue: (r) => r.pallet.code,
    },
    { key: 'units', header: ps.colUnits, kind: 'number', render: (r) => formatNumber(r.units), sortValue: (r) => r.units },
    {
      key: 'contents',
      header: ps.colContents,
      kind: 'text',
      render: (r) =>
        r.lines.length === 0 ? (
          <span className="text-subtle">—</span>
        ) : (
          <span className="block max-w-md min-w-48 text-sm">
            {r.lines
              .slice(0, 3)
              .map((l) => `${formatNumber(l.units)} ${l.label}`)
              .join(' · ')}
            {r.lines.length > 3 && ' …'}
          </span>
        ),
    },
    {
      key: 'created',
      header: ps.colCreated,
      kind: 'date',
      render: (r) => formatDateTime(new Date(r.pallet.createdAt)),
      sortValue: (r) => r.pallet.createdAt,
    },
    {
      key: 'createdBy',
      header: ps.colCreatedBy,
      kind: 'text',
      render: (r) => <span className="whitespace-nowrap">{r.pallet.createdBy.name}</span>,
      sortValue: (r) => r.pallet.createdBy.name,
    },
  ]

  const sorted = sortRows(filtered, columns, sort, lang)
  const paged = pageOf(sorted, page, pageSize)
  const people = Array.from(new Set(pallets.map((p) => p.createdBy.name)))
    .sort((a, b) => a.localeCompare(b, lang))
    .map((n) => ({ value: n, label: n }))

  function handleScan() {
    const code = palletFromScan(scan)
    if (!code) {
      setScanError(s.scanEmpty)
      return
    }
    const found = pallets.find((p) => p.code.toUpperCase() === code)
    if (!found) {
      setScanError(fill(ps.scanNotFound, { code }))
      return
    }
    setScan('')
    onOpen(found.id)
  }

  function newPallet() {
    if (!user) return
    const r = createPallet({ id: user.id, name: user.name })
    if (r.ok) onOpen(r.value.id)
  }

  return (
    <div className="flex flex-col gap-4">
      {missingLink && <Alert tone="warning">{fill(ps.scanNotFound, { code: missingLink })}</Alert>}
      {gone && <Alert tone="warning">{ps.notFound}</Alert>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:max-w-md">
          <ScanField
            label={ps.scanLabel}
            value={scan}
            onValueChange={(v) => {
              setScan(v)
              setScanError(undefined)
            }}
            buttonLabel={ps.scanButton}
            onSubmit={handleScan}
            error={scanError}
          />
        </div>
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={newPallet}>
            {ps.new}
          </Button>
        )}
      </div>
      <SearchInput
        className="w-full sm:max-w-sm"
        label={ps.search}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setPage(1)
        }}
      />
      <FilterBar
        active={createdBy !== ALL || !!range.from || !!range.to}
        onClear={() => {
          setCreatedBy(ALL)
          setRange({ from: '', to: '' })
          setPage(1)
        }}
      >
        <FilterSelect
          label={ps.colCreatedBy}
          value={createdBy}
          onChange={(v) => {
            setCreatedBy(v)
            setPage(1)
          }}
          options={people}
        />
        <DateRangeFilter
          label={ps.colCreated}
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
        rowKey={(r) => r.pallet.id}
        onRowClick={(r) => onOpen(r.pallet.id)}
        empty={pallets.length === 0 ? ps.empty : t.table.empty}
        sort={sort}
        onSortChange={(v) => {
          setSort(v)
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

type DetailDialog = { kind: 'print' } | { kind: 'history'; key: string } | null

/** Página do pallet: o que tem nele, bipar itens para pôr nele, tirar itens e imprimir a folha. */
function PalletDetail({ pallet, editable, onBack }: { pallet: Pallet; editable: boolean; onBack: () => void }) {
  const { t, lang, formatDateTime, formatNumber } = useI18n()
  const { user } = useAuth()
  const { typeName } = useDevices()
  const { items, move } = useEstoque()
  const s = t.stock
  const ps = s.pallets
  const [scan, setScan] = useState('')
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning' | 'danger'; text: string } | null>(null)
  const [dialog, setDialog] = useState<DetailDialog>(null)
  const [sort, setSort] = useState<SortState | null>(null)
  const scanRef = useRef<HTMLInputElement>(null)

  const inside = items.filter((i) => i.palletId === pallet.id && isIn(i))
  const lines = summarize(inside, typeName, lang)
  const units = inside.reduce((n, i) => n + i.quantity, 0)
  const by = { id: user?.id ?? '', name: user?.name ?? '' }

  function handleScan() {
    const code = normCode(scan)
    if (!code) {
      setFeedback({ tone: 'warning', text: s.scanEmpty })
      return
    }
    const found = items.filter((i) => normCode(i.serial) === code)
    const item = found.find(isIn) ?? found[0]
    setScan('')
    if (!item) {
      setFeedback({ tone: 'danger', text: fill(ps.itemNotFound, { code: scan.trim() }) })
    } else if (!isIn(item)) {
      setFeedback({ tone: 'warning', text: fill(ps.itemOut, { item: nameOf(item, typeName) }) })
    } else if (item.palletId === pallet.id) {
      setFeedback({ tone: 'warning', text: fill(ps.already, { item: nameOf(item, typeName) }) })
    } else {
      const r = move([item.key], pallet.id, by)
      setFeedback(
        r.ok
          ? { tone: 'success', text: fill(ps.added, { item: nameOf(item, typeName) }) }
          : { tone: 'danger', text: errorText(t, r.error) },
      )
    }
    scanRef.current?.focus()
  }

  const columns: Column<StockItem>[] = [
    {
      key: 'serial',
      header: s.colSerial,
      kind: 'code',
      render: (i) => (i.serial ? <span className="whitespace-nowrap">{i.serial}</span> : <span className="font-sans text-sm">—</span>),
      sortValue: (i) => i.serial,
    },
    { key: 'type', header: s.colType, kind: 'text', render: (i) => <span className="whitespace-nowrap">{typeName(i.type)}</span>, sortValue: (i) => typeName(i.type) },
    { key: 'brand', header: s.colBrand, kind: 'text', render: (i) => i.brand || '—', sortValue: (i) => i.brand },
    { key: 'model', header: s.colModel, kind: 'text', render: (i) => <span className="block min-w-28">{i.model || '—'}</span>, sortValue: (i) => i.model },
    {
      key: 'grade',
      header: s.colGrade,
      kind: 'text',
      render: (i) => (i.grade ? <span className="font-semibold">{i.grade}</span> : <span className="text-subtle">—</span>),
      sortValue: (i) => (i.grade ? GRADES.indexOf(i.grade) : ''),
    },
    { key: 'quantity', header: s.colQuantity, kind: 'number', render: (i) => formatNumber(i.quantity), sortValue: (i) => i.quantity },
    {
      key: 'status',
      header: s.colStatus,
      kind: 'status',
      render: (i) => <StatusBadge tone={STOCK_STATUS_TONE[i.status]} label={s.statuses[i.status]} />,
      sortValue: (i) => STOCK_STATUSES.indexOf(i.status),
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
            {editable && (
              <MenuItem icon={<PackageMinus aria-hidden />} onSelect={() => move([i.key], null, by)}>
                {ps.remove}
              </MenuItem>
            )}
          </MenuContent>
        </Menu>
      ),
    },
  ]

  const historyItem = dialog?.kind === 'history' ? items.find((i) => i.key === dialog.key) : undefined

  return (
    <div className="flex flex-col gap-5">
      <ItemHeader
        backLabel={ps.back}
        onBack={onBack}
        title={<span className="font-mono">{pallet.code}</span>}
        subtitle={fill(ps.created, { date: formatDateTime(new Date(pallet.createdAt)), name: pallet.createdBy.name })}
        actions={
          <Button variant="secondary" icon={<Printer className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'print' })}>
            {ps.print}
          </Button>
        }
        focusTitle
      />

      <Card>
        <CardHeader title={ps.summary} description={fill(ps.units, { n: formatNumber(units) })} />
        <div className="px-5 py-4">
          {lines.length === 0 ? (
            <p className="text-sm text-subtle">{ps.contentsEmpty}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2">
              {lines.map((l) => (
                <li key={l.key} className="flex min-w-0 gap-3 text-sm">
                  <span className="w-12 shrink-0 text-right font-semibold text-ink tabular-nums">{formatNumber(l.units)}</span>
                  <span className="min-w-0 break-words text-ink">{l.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {editable && (
        <div className="flex flex-col gap-2 sm:max-w-md">
          <ScanField
            label={ps.scanItem}
            value={scan}
            onValueChange={(v) => {
              setScan(v)
              setFeedback(null)
            }}
            buttonLabel={ps.scanItemButton}
            onSubmit={handleScan}
            inputRef={scanRef}
          />
          {feedback && (
            <div role="status">
              <Alert tone={feedback.tone}>{feedback.text}</Alert>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">{ps.contents}</h3>
        <Table
          columns={columns}
          rows={sortRows(inside, columns, sort, lang)}
          rowKey={(i) => i.key}
          onRowClick={(i) => setDialog({ kind: 'history', key: i.key })}
          empty={ps.contentsEmpty}
          sort={sort}
          onSortChange={setSort}
        />
      </div>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        {dialog?.kind === 'print' && <PalletPrintDialog pallet={pallet} lines={lines} />}
        {historyItem && <HistoryDialog key={historyItem.key} item={historyItem} />}
      </Dialog>
    </div>
  )
}
