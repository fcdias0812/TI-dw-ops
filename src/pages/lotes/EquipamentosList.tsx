import { Award, FileText, HardDrive, MoreHorizontal, Pencil, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ALL, DateRangeFilter, FilterBar, FilterSelect } from '../../components/ui/Filters'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { DEVICE_FLAGS, FLAG_TONE, type DeviceFlag } from '../../config/devices'
import { DOCS_PER_DEVICE, GRADES, type Grade } from '../../config/processing'
import { normCode } from '../../data/device-lookup'
import { blocksOf, missingComponentsOf, nameIn, useDevices } from '../../data/devices-context'
import { hasSsd, type Equipamento } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { pageOf, sortRows, type PageSize, type SortState } from '../../lib/list'
import { todayISO } from '../../lib/dates'

/** Sem valor no filtro (ex.: equipamento sem marca). */
const EMPTY = '__empty__'

/** Filtro de bloqueios: equipamento sem nenhum. */
const NO_BLOCK = '__noBlock__'

/** Filtro de componentes: equipamento sem nenhum faltando. */
const NO_MISSING = '__noMissing__'

type FilterKey = 'category' | 'marca' | 'modelo' | 'flag' | 'block' | 'component' | 'grade' | 'user'

const NO_FILTERS: Record<FilterKey, string> = {
  category: ALL,
  marca: ALL,
  modelo: ALL,
  flag: ALL,
  block: ALL,
  component: ALL,
  grade: ALL,
  user: ALL,
}

interface EquipamentosListProps {
  equipamentos: Equipamento[]
  /** Abre o equipamento para corrigir (só para quem pode editar). */
  onOpen?: (equipamento: Equipamento) => void
  /** Pede para excluir o equipamento (só para quem pode editar). */
  onRemove?: (equipamento: Equipamento) => void
  /** Documentos de sanitização por equipamento: com isto aparece a coluna Sanitização. */
  docs?: { count: Map<string, number>; validatedIds: Set<string> }
  /** Abre os documentos do equipamento (other = envio do SSD sanitizado em outro equipamento). */
  onDocs?: (equipamento: Equipamento, other: boolean) => void
  /** Mostra a opção "SSD sanitizado em outro equipamento" (quem pode enviar documentos). */
  canSendDocs?: boolean
  /** A partir da etapa Testes + Grade: coluna e filtro da grade. */
  grades?: boolean
  /** Abre a janela de gradear o equipamento (etapa Testes + Grade, quem pode editar). */
  onGrade?: (equipamento: Equipamento) => void
  /** Imprime a etiqueta do equipamento (a partir da etapa de sanitização). */
  onLabel?: (equipamento: Equipamento) => void
}

/** Lista dos equipamentos conferidos no lote: busca, filtros por coluna, ordenação e páginas. */
export function EquipamentosList({ equipamentos, onOpen, onRemove, docs, onDocs, canSendDocs, grades, onGrade, onLabel }: EquipamentosListProps) {
  const { t, lang, formatDateTime } = useI18n()
  const { questions, typeName } = useDevices()
  const l = t.lotes
  const d = t.devices
  // bloqueios: perguntas marcadas como bloqueio respondidas com Sim (BIOS, iCloud, MDM…)
  const blocks = (e: Equipamento) => blocksOf(questions, e.checks)
  const blockLabel = (id: string) => nameIn(questions.find((q) => q.id === id)?.block, lang) || id
  // componentes que faltam: perguntas de componente respondidas com Não (SSD, RAM…)
  const missing = (e: Equipamento) => missingComponentsOf(questions, e.checks)
  const missingLabel = (id: string) => fill(l.missingComponent, { name: nameIn(questions.find((q) => q.id === id)?.component, lang) || id })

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
    // vários bloqueios no mesmo equipamento: o filtro confere um a um (matches)
    block: (e) =>
      blocks(e)
        .map((q) => q.id)
        .join(' '),
    component: (e) =>
      missing(e)
        .map((q) => q.id)
        .join(' '),
    grade: (e) => e.grade ?? '',
    user: (e) => e.userName,
  }
  const labelOf: Record<FilterKey, (v: string) => string> = {
    category: typeName,
    marca: (v) => v,
    modelo: (v) => v,
    flag: (v) => d.flags[v as DeviceFlag] ?? v,
    block: blockLabel,
    component: missingLabel,
    grade: (v) => v,
    user: (v) => v,
  }

  function matches(key: FilterKey, e: Equipamento, want: string) {
    if (key === 'block') {
      const ids = blocks(e).map((q) => q.id)
      return want === NO_BLOCK ? ids.length === 0 : ids.includes(want)
    }
    if (key === 'component') {
      const ids = missing(e).map((q) => q.id)
      return want === NO_MISSING ? ids.length === 0 : ids.includes(want)
    }
    const v = valueOf[key](e)
    return want === EMPTY ? v === '' : v === want
  }

  function options(key: FilterKey) {
    if (key === 'block') {
      // na ordem da lista de perguntas; "Sem bloqueio" no fim
      const used = new Set(equipamentos.flatMap((e) => blocks(e).map((q) => q.id)))
      const list = questions.filter((q) => used.has(q.id)).map((q) => ({ value: q.id, label: blockLabel(q.id) }))
      return equipamentos.some((e) => blocks(e).length === 0) ? [...list, { value: NO_BLOCK, label: l.noBlocks }] : list
    }
    if (key === 'component') {
      const used = new Set(equipamentos.flatMap((e) => missing(e).map((q) => q.id)))
      const list = questions.filter((q) => used.has(q.id)).map((q) => ({ value: q.id, label: missingLabel(q.id) }))
      return equipamentos.some((e) => missing(e).length === 0) ? [...list, { value: NO_MISSING, label: l.noMissingComponents }] : list
    }
    const values = Array.from(new Set(equipamentos.map(valueOf[key])))
    const list = values
      .filter((v) => v !== '')
      .map((v) => ({ value: v, label: labelOf[key](v) }))
      .sort((a, b) =>
        key === 'flag'
          ? DEVICE_FLAGS.indexOf(a.value as DeviceFlag) - DEVICE_FLAGS.indexOf(b.value as DeviceFlag)
          : key === 'grade'
            ? GRADES.indexOf(a.value as Grade) - GRADES.indexOf(b.value as Grade)
            : a.label.localeCompare(b.label, lang),
      )
    return values.includes('') ? [...list, { value: EMPTY, label: key === 'grade' ? t.grading.noGrade : l.noValue }] : list
  }

  const allColumns: (Column<Equipamento> | false)[] = [
    {
      key: 'serial',
      header: d.fields.serial,
      kind: 'code',
      render: (e) =>
        onOpen ? (
          <RowLink label={fill(l.editDevice, { serial: e.info.serial ?? '' })} onClick={() => onOpen(e)}>
            <span className="whitespace-nowrap">{e.info.serial ?? '—'}</span>
          </RowLink>
        ) : (
          <span className="whitespace-nowrap">{e.info.serial ?? '—'}</span>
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
          {typeName(e.category)}
          {e.info.oQueE && <span className="block text-xs text-subtle">{e.info.oQueE}</span>}
        </span>
      ),
      sortValue: (e) => typeName(e.category),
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
      key: 'block',
      header: l.colBlocks,
      kind: 'status',
      render: (e) => {
        const list = blocks(e)
        return list.length === 0 ? (
          <span className="text-subtle">—</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {list.map((q) => (
              <StatusBadge key={q.id} tone="warning" label={blockLabel(q.id)} />
            ))}
          </span>
        )
      },
      // pelos nomes dos bloqueios; sem bloqueio fica junto (vazio)
      sortValue: (e) =>
        blocks(e)
          .map((q) => blockLabel(q.id))
          .join(', '),
    },
    {
      key: 'component',
      header: l.colComponents,
      kind: 'status',
      render: (e) => {
        const list = missing(e)
        return list.length === 0 ? (
          <span className="text-subtle">—</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {list.map((q) => (
              <StatusBadge key={q.id} tone="warning" label={missingLabel(q.id)} />
            ))}
          </span>
        )
      },
      sortValue: (e) =>
        missing(e)
          .map((q) => missingLabel(q.id))
          .join(', '),
    },
    !!docs && {
      key: 'docs',
      header: t.docs.colDocs,
      kind: 'status',
      render: (e) => {
        // sem SSD não tem o que apagar
        if (!hasSsd(e)) return <StatusBadge tone="neutral" label={t.docs.notApplicable} />
        const n = docs.count.get(e.id) ?? 0
        return (
          <span className="flex flex-wrap gap-1">
            <StatusBadge
              tone={n >= DOCS_PER_DEVICE ? 'success' : n > 0 ? 'warning' : 'neutral'}
              label={fill(t.docs.countBadge, { count: String(n) })}
            />
            {docs.validatedIds.has(e.id) && <StatusBadge tone="success" label={t.docs.validatedBadge} />}
          </span>
        )
      },
      sortValue: (e) => (hasSsd(e) ? (docs.count.get(e.id) ?? 0) * 2 + (docs.validatedIds.has(e.id) ? 1 : 0) : -1),
    },
    !!grades && {
      key: 'grade',
      header: t.grading.colGrade,
      kind: 'status',
      render: (e) =>
        e.grade ? (
          <span className="font-semibold whitespace-nowrap text-ink">{e.grade}</span>
        ) : (
          <StatusBadge tone="neutral" label={t.grading.noGrade} />
        ),
      // sem grade por último
      sortValue: (e) => (e.grade ? GRADES.indexOf(e.grade) : GRADES.length),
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
    !!(onOpen || onRemove || onDocs || onGrade || onLabel) && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (e) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(l.deviceActions, { serial: e.info.serial ?? '' })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            {onGrade && (
              <MenuItem icon={<Award aria-hidden />} onSelect={() => onGrade(e)}>
                {t.grading.gradeAction}
              </MenuItem>
            )}
            {onLabel && (
              <MenuItem icon={<Printer aria-hidden />} onSelect={() => onLabel(e)}>
                {t.label.menu}
              </MenuItem>
            )}
            {onOpen && (
              <MenuItem icon={<Pencil aria-hidden />} onSelect={() => onOpen(e)}>
                {t.clientes.edit}
              </MenuItem>
            )}
            {onDocs && (
              <MenuItem icon={<FileText aria-hidden />} onSelect={() => onDocs(e, false)}>
                {t.docs.docsMenu}
              </MenuItem>
            )}
            {onDocs && canSendDocs && hasSsd(e) && (
              <MenuItem icon={<HardDrive aria-hidden />} onSelect={() => onDocs(e, true)}>
                {t.docs.otherMenu}
              </MenuItem>
            )}
            {onRemove && (
              <>
                <MenuSeparator />
                <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => onRemove(e)}>
                  {t.clientes.remove}
                </MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((c): c is Column<Equipamento> => c !== false)

  const q = normCode(query)
  const filtered = equipamentos.filter((e) => {
    if (q && ![e.info.serial, e.info.imei, e.info.patrimonio].some((v) => normCode(v).includes(q))) return false
    for (const key of Object.keys(filters) as FilterKey[]) {
      const want = filters[key]
      if (want !== ALL && !matches(key, e, want)) return false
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
    block: l.colBlocks,
    component: l.colComponents,
    grade: t.grading.colGrade,
    user: l.colCheckedBy,
  }
  // a grade só entra nos filtros a partir da etapa Testes + Grade
  const filterKeys = (Object.keys(filterLabels) as FilterKey[]).filter((key) => key !== 'grade' || grades)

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
        {filterKeys.map((key) => (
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
