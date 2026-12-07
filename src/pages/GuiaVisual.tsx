import {
  Download,
  Eye,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Users,
  House,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  MousePointerClick,
  Palette,
  History,
  Info,
  PanelLeftClose,
  RefreshCw,
  Plus,
  ScanQrCode,
  Sun,
  Trash2,
  Workflow,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { LanguageSelect } from '../components/preferences/LanguageSelect'
import { ThemeSwitch } from '../components/preferences/ThemeSwitch'
import { AccessMatrix } from '../components/ui/AccessMatrix'
import { Alert } from '../components/ui/Alert'
import { ConnectionNotice } from '../components/ui/ConnectionNotice'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { CommandList } from '../components/ui/CommandList'
import { Card, CardHeader } from '../components/ui/Card'
import { ChangeList } from '../components/ui/ChangeList'
import { CheckList } from '../components/ui/CheckList'
import { CheckMatrix } from '../components/ui/CheckMatrix'
import { DayMonthInput } from '../components/ui/DayMonthInput'
import { DetailList } from '../components/ui/DetailList'
import { DeviceLabel } from '../components/ui/DeviceLabel'
import { PalletSheet, PalletSheetPreview } from '../components/ui/PalletSheet'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from '../components/ui/Dialog'
import { DurationInput } from '../components/ui/DurationInput'
import { Field } from '../components/ui/Field'
import { FileCard, FileDrop, FilePickButton } from '../components/ui/FileDrop'
import { GradePicker } from '../components/ui/GradePicker'
import { ALL, DateRangeFilter, FilterBar, FilterSelect } from '../components/ui/Filters'
import { Flag } from '../components/ui/Flag'
import { ItemHeader } from '../components/ui/ItemHeader'
import { LocalizedFields } from '../components/ui/LocalizedFields'
import { LockToggle } from '../components/ui/LockToggle'
import { LockedSection } from '../components/ui/LockedSection'
import { Logo } from '../components/ui/Logo'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../components/ui/Menu'
import { Pagination } from '../components/ui/Pagination'
import { PhotoSlot } from '../components/ui/PhotoSlot'
import { QrScanner } from '../components/ui/QrScanner'
import { ScanField } from '../components/ui/ScanField'
import { SearchInput } from '../components/ui/SearchInput'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { SlaBadge } from '../components/ui/SlaBadge'
import { formatDuration } from './sla/describe'
import { Select } from '../components/ui/Select'
import { StagePicker } from '../components/ui/StagePicker'
import { StatCard } from '../components/ui/StatCard'
import { BarList } from '../components/ui/BarList'
import { Checkbox } from '../components/ui/CheckList'
import { StatusBadge, type Tone } from '../components/ui/StatusBadge'
import { StepList } from '../components/ui/StepList'
import { Stopwatch } from '../components/ui/Stopwatch'
import { RowLink, Table, type Column } from '../components/ui/Table'
import { TabPanel, Tabs } from '../components/ui/Tabs'
import { Timeline } from '../components/ui/Timeline'
import { TimerList } from '../components/ui/TimerList'
import { Tooltip } from '../components/ui/Tooltip'
import { YesNoSwitch } from '../components/ui/YesNoSwitch'
import { APP_NAME } from '../config/app'
import { DEFAULT_LABEL_SIZE } from '../config/labels'
import { STOCK_DESTINATIONS, STOCK_STATUSES, STOCK_STATUS_TONE, palletUrl } from '../config/stock'
import { DEVICE_FLAGS, FLAG_TONE, formatDeviceField } from '../config/devices'
import { BUILTIN_CARGOS, type Access, type BuiltinCargo } from '../config/permissions'
import type { LocalizedName } from '../data/devices-context'
import { GRADES, PROCESSING_STAGES, type Grade, type ProcessingStage } from '../config/processing'
import { suggestMapping } from '../config/sheets'
import { APP_VERSION } from '../config/versions'
import { LANGUAGES, useI18n } from '../i18n/context'
import { useImageViewerTexts } from '../i18n/use-image-viewer'
import { ImageViewer } from '../components/ui/ImageViewer'
import { pageOf, sortRows, type PageSize, type SortState } from '../lib/list'
import { todayISO } from '../lib/dates'
import { fill } from '../lib/fill'
import { useTheme } from '../theme/context'
import { MappingEditor } from './categorias-clientes/MappingEditor'
import { GradeHelp } from './lotes/GradeHelp'
import { stagePickerItems } from './lotes/stage-items'

/**
 * GUIA VISUAL — é a regra do sistema.
 * Toda tela usa SÓ os componentes mostrados aqui (pasta components/ui) e as cores
 * definidas em index.css. Se uma tela precisar de algo que não está aqui,
 * o componente novo entra primeiro neste guia e só depois na tela.
 * Os dados desta página são apenas de exemplo.
 */

const TONES: Tone[] = ['success', 'warning', 'danger', 'info', 'neutral']

const SWATCHES = [
  { key: 'primary', className: 'bg-primary' },
  { key: 'success', className: 'bg-success' },
  { key: 'warning', className: 'bg-warning' },
  { key: 'danger', className: 'bg-danger' },
  { key: 'info', className: 'bg-info' },
  { key: 'neutral', className: 'bg-neutral' },
  { key: 'sidebar', className: 'bg-sidebar' },
] as const

interface ExampleRow {
  n: number
  qty: number
  date: Date
  tone: Tone
}

const ROWS: ExampleRow[] = [
  { n: 1, qty: 40, date: new Date('2026-12-05T12:14:00Z'), tone: 'success' },
  { n: 2, qty: 12, date: new Date('2026-12-05T13:02:00Z'), tone: 'info' },
  { n: 3, qty: 7, date: new Date('2026-12-05T13:47:00Z'), tone: 'warning' },
  { n: 4, qty: 25, date: new Date('2026-12-04T20:30:00Z'), tone: 'danger' },
  { n: 5, qty: 3, date: new Date('2026-12-04T18:05:00Z'), tone: 'neutral' },
]

function Section({ id, title, description, children }: { id?: string; title: string; description: string; children: ReactNode }) {
  return (
    <Card id={id} className={id ? 'scroll-mt-4' : undefined}>
      <CardHeader title={title} description={description} />
      <div className="p-5">{children}</div>
    </Card>
  )
}

function Rules({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 flex flex-col gap-1.5">
      {items.map((text) => (
        <li
          key={text}
          className="flex gap-2 text-sm text-muted before:mt-2 before:size-1 before:shrink-0 before:rounded-full before:bg-subtle"
        >
          {text}
        </li>
      ))}
    </ul>
  )
}

/** Miniatura do menu lateral (aberto ou recolhido) só para ilustrar. */
function SidebarPreview({ collapsed }: { collapsed: boolean }) {
  const { t } = useI18n()
  const categories = [
    { title: '', items: [{ icon: House, label: t.pages.inicio.title, active: true }] },
    { title: t.nav.categories.administracao, items: [{ icon: Users, label: t.pages.usuarios.title, active: false }] },
    { title: t.nav.categories.sistema, items: [{ icon: Palette, label: t.pages.guiaVisual.title, active: false }] },
  ]
  return (
    <div
      className={`flex h-[26rem] flex-col rounded-xl bg-sidebar text-sidebar-ink shadow-card ${collapsed ? 'w-[72px]' : 'w-60'}`}
      aria-hidden
    >
      <div className={`flex h-14 items-center gap-2.5 border-b border-sidebar-border ${collapsed ? 'justify-center' : 'px-4'}`}>
        <Logo variant="simbolo" className="size-9" />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold">{APP_NAME}</p>
            <p className="truncate text-xs text-sidebar-muted">{t.app.subtitle}</p>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-3">
        {categories.map((c) => (
          <div key={c.title} className="flex flex-col gap-1">
            {c.title && (
              <div className={`flex h-5 items-center ${collapsed ? 'px-2' : 'px-3'}`}>
                {collapsed ? (
                  <hr className="w-full border-sidebar-border" />
                ) : (
                  <p className="truncate text-xs font-semibold tracking-wide text-sidebar-muted uppercase">{c.title}</p>
                )}
              </div>
            )}
            {c.items.map(({ icon: Icon, label, active }) => (
              <div
                key={label}
                className={`relative flex h-10 items-center gap-3 rounded-lg text-sm font-medium ${collapsed ? 'justify-center' : 'px-3'} ${active ? 'bg-sidebar-active' : 'text-sidebar-muted'}`}
              >
                {active && <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-accent" />}
                <Icon className="size-5" />
                {!collapsed && label}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 border-t border-sidebar-border p-3 text-sm font-medium text-sidebar-muted">
        <div className={`flex h-10 items-center gap-3 ${collapsed ? 'justify-center' : 'px-3'}`}>
          <History className="size-5" />
          {!collapsed && `${t.versions.label} ${APP_VERSION}`}
        </div>
        <div className={`flex h-10 items-center gap-3 ${collapsed ? 'justify-center' : 'px-3'}`}>
          <PanelLeftClose className={`size-5 ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && t.nav.collapse}
        </div>
      </div>
    </div>
  )
}

/** Colunas de exemplo (títulos de uma planilha de cliente, não são texto do sistema). */
const SAMPLE_SHEET_COLUMNS = [
  { key: 'A', title: 'SERIAL', groups: [] },
  { key: 'B', title: 'Asset Tag', groups: [] },
  { key: 'C', title: 'Type', groups: [] },
  { key: 'D', title: 'Make', groups: [] },
  { key: 'E', title: 'Observação', groups: [] },
  { key: 'F', title: 'Observation', groups: [] },
]

export function GuiaVisual() {
  const { t, lang, formatDateTime, formatNumber } = useI18n()
  const { theme } = useTheme()
  const [sampleRole, setSampleRole] = useState<BuiltinCargo>('tecnico')
  const [sampleAccess, setSampleAccess] = useState<Record<'a' | 'b', Access>>({ a: 'edit', b: 'view' })
  const [sampleActions, setSampleActions] = useState<Record<'a' | 'b', boolean>>({ a: true, b: false })
  const [sampleBar, setSampleBar] = useState<string | null>(null)
  const [sampleChecks, setSampleChecks] = useState<string[]>(['A', 'B'])
  const [sampleGrade, setSampleGrade] = useState<Grade>()
  const [sampleQr, setSampleQr] = useState(false)
  const [sampleQrText, setSampleQrText] = useState<string>()
  const [samplePhoto, setSamplePhoto] = useState<string>()
  const [sampleViewer, setSampleViewer] = useState(false)
  const [sampleMapping, setSampleMapping] = useState(() => suggestMapping(SAMPLE_SHEET_COLUMNS))
  const viewer = useImageViewerTexts()
  const [sampleTimers, setSampleTimers] = useState(() => [
    { id: 'CV49S93', since: new Date(Date.now() - 12 * 60000).toISOString() },
    { id: '7KQ2LM1', since: new Date(Date.now() - 3 * 60000).toISOString() },
  ])
  const [sampleStages, setSampleStages] = useState<ProcessingStage[]>(() =>
    PROCESSING_STAGES.filter((s) => s !== 'aguardarCliente' && s !== 'cod'),
  )
  const [sampleSteps, setSampleSteps] = useState(['1', '2', '3'])
  const [sampleTab, setSampleTab] = useState<'1' | '2'>('1')
  const [sampleLocked, setSampleLocked] = useState(true)
  const [sampleSort, setSampleSort] = useState<SortState | null>({ key: 'date', dir: 'desc' })
  const [sampleStatus, setSampleStatus] = useState(ALL)
  const [sampleRange, setSampleRange] = useState({ from: '', to: '' })
  const [samplePage, setSamplePage] = useState(1)
  const [samplePageSize, setSamplePageSize] = useState<PageSize>(10)
  const [sampleYesNo, setSampleYesNo] = useState({ q1: true, q2: false, q3: false, q4: true })
  const [sampleModel, setSampleModel] = useState('latitude 5420')
  const [sampleName, setSampleName] = useState<LocalizedName>({ 'pt-BR': 'Notebook', en: 'Laptop', 'zh-TW': '' })
  const [sampleDuration, setSampleDuration] = useState({ value: '4', unit: 'hours' as 'hours' | 'days' })
  const [sampleDayMonth, setSampleDayMonth] = useState({ day: 21, month: 12 })
  const [guardedOpen, setGuardedOpen] = useState(false)
  // início do cronômetro: quando a página abriu (exemplo contando) e quando a janela protegida abriu
  const [stopwatchSince] = useState(() => new Date().toISOString())
  const [guardedSince, setGuardedSince] = useState(stopwatchSince)
  const [guardedConfirm, setGuardedConfirm] = useState(false)
  const [scanKind, setScanKind] = useState('1')
  const [scanValue, setScanValue] = useState('')
  const [scanResult, setScanResult] = useState<{ error?: string; found?: string }>({})
  const [sampleLockedValue, setSampleLockedValue] = useState('1')
  const g = t.guide
  // linha aberta na lista de exemplo (mostrada em "Página de um item")
  const [openedRow, setOpenedRow] = useState<ExampleRow | null>(null)
  const sampleCode = (r: ExampleRow) => `EX-${String(r.n).padStart(4, '0')}`

  const statusLabel: Record<Tone, string> = {
    success: g.status.success,
    warning: g.status.warning,
    danger: g.status.danger,
    info: g.status.info,
    neutral: g.status.neutral,
  }

  const columns: Column<ExampleRow>[] = [
    { key: 'code', header: g.list.code, kind: 'code', render: (r) => <RowLink onClick={() => setOpenedRow(r)}>{sampleCode(r)}</RowLink> },
    { key: 'name', header: g.list.name, kind: 'text', render: (r) => `${g.list.rowName} ${r.n}` },
    { key: 'qty', header: g.list.qty, kind: 'number', render: (r) => formatNumber(r.qty) },
    { key: 'date', header: g.list.date, kind: 'date', render: (r) => formatDateTime(r.date) },
    { key: 'status', header: g.list.status, kind: 'status', render: (r) => <StatusBadge tone={r.tone} label={statusLabel[r.tone]} /> },
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: () => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t.common.actions}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />}>{g.overlays.menuItem1}</MenuItem>
            <MenuItem icon={<KeyRound aria-hidden />}>{g.overlays.menuItem2}</MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 aria-hidden />}>
              {g.buttons.danger}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]

  const sortableColumns: Column<ExampleRow>[] = [
    { key: 'code', header: g.list.code, kind: 'code', render: (r) => sampleCode(r), sortValue: (r) => sampleCode(r) },
    { key: 'name', header: g.list.name, kind: 'text', render: (r) => `${g.list.rowName} ${r.n}`, sortValue: (r) => r.n },
    { key: 'qty', header: g.list.qty, kind: 'number', render: (r) => formatNumber(r.qty), sortValue: (r) => r.qty },
    { key: 'date', header: g.list.date, kind: 'date', render: (r) => formatDateTime(r.date), sortValue: (r) => r.date.toISOString() },
    {
      key: 'status',
      header: g.list.status,
      kind: 'status',
      render: (r) => <StatusBadge tone={r.tone} label={statusLabel[r.tone]} />,
      sortValue: (r) => statusLabel[r.tone],
    },
  ]
  const fullRows = sortRows(
    ROWS.filter(
      (r) =>
        (sampleStatus === ALL || r.tone === sampleStatus) &&
        (!sampleRange.from || todayISO(r.date) >= sampleRange.from) &&
        (!sampleRange.to || todayISO(r.date) <= sampleRange.to),
    ),
    sortableColumns,
    sampleSort,
    lang,
  )
  const fullPage = pageOf(fullRows, samplePage, samplePageSize)

  return (
    <div className="flex flex-col gap-6">
      <Alert tone="info">
        <strong className="font-semibold">{g.bannerStrong}</strong> {g.banner}
      </Alert>

      {/* LOGO */}
      <Section title={g.logo.title} description={g.logo.description}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <figure className="flex flex-col gap-2">
            <div className="grid h-32 place-items-center rounded-lg border border-border bg-white p-6">
              <Logo variant="colorido" className="h-14" />
            </div>
            <figcaption className="text-sm">
              <span className="font-semibold text-ink">{g.logo.color}</span>
              <span className="text-subtle"> · {g.logo.colorUse}</span>
            </figcaption>
          </figure>
          <figure className="flex flex-col gap-2">
            <div className="grid h-32 place-items-center rounded-lg border border-border bg-night p-6">
              <Logo variant="branco" className="h-14" />
            </div>
            <figcaption className="text-sm">
              <span className="font-semibold text-ink">{g.logo.white}</span>
              <span className="text-subtle"> · {g.logo.whiteUse}</span>
            </figcaption>
          </figure>
          <figure className="flex flex-col gap-2">
            <div className="grid h-32 place-items-center rounded-lg bg-sidebar p-6">
              <Logo variant="simbolo" className="size-16" />
            </div>
            <figcaption className="text-sm">
              <span className="font-semibold text-ink">{g.logo.symbol}</span>
              <span className="text-subtle"> · {g.logo.symbolUse}</span>
            </figcaption>
          </figure>
        </div>
        <Rules items={[g.logo.rule1, g.logo.rule2, g.logo.rule3]} />
      </Section>

      {/* CORES */}
      <Section title={g.colors.title} description={g.colors.description}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SWATCHES.map((s) => (
            <li key={s.key} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <span className={`size-10 shrink-0 rounded-lg ${s.className}`} aria-hidden />
              <div>
                <p className="text-sm font-semibold text-ink">{g.colors[s.key]}</p>
                <p className="text-xs text-subtle">{g.colors[`${s.key}Use`]}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* TEMA */}
      <Section title={g.theme.title} description={g.theme.description}>
        <div className="flex flex-wrap gap-3">
          {[
            { key: 'light', icon: Sun, label: t.profile.themeLight },
            { key: 'dark', icon: Moon, label: t.profile.themeDark },
            { key: 'system', icon: Monitor, label: t.profile.themeSystem },
          ].map(({ key, icon: Icon, label }) => {
            const active = key === theme
            return (
              <span
                key={key}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${active ? 'border-primary bg-primary-soft font-semibold text-primary-ink' : 'border-border text-muted'}`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </span>
            )
          })}
        </div>
        <Rules items={[g.theme.rule1, g.theme.rule2]} />
      </Section>

      {/* MENU LATERAL */}
      <Section title={g.sidebar.title} description={g.sidebar.description}>
        <div className="flex flex-wrap items-start gap-6">
          <SidebarPreview collapsed={false} />
          <div className="flex items-start gap-3">
            <SidebarPreview collapsed />
            <span className="relative mt-[70px] rounded-lg bg-tooltip px-3 py-1.5 text-xs font-semibold text-tooltip-ink shadow-pop before:absolute before:top-1/2 before:-left-1 before:size-2 before:-translate-y-1/2 before:rotate-45 before:bg-tooltip">
              {t.pages.inicio.title}
            </span>
          </div>
        </div>
        <Rules items={[g.sidebar.rule1, g.sidebar.rule2, g.sidebar.rule5, g.sidebar.rule3, g.sidebar.rule4]} />
      </Section>

      {/* BOTÕES */}
      <Section title={g.buttons.title} description={g.buttons.description}>
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={<Plus className="size-4" aria-hidden />}>{g.buttons.primary}</Button>
          <Button variant="secondary" icon={<Download className="size-4" aria-hidden />}>
            {g.buttons.secondary}
          </Button>
          <Button variant="ghost">{g.buttons.ghost}</Button>
          <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />}>
            {g.buttons.danger}
          </Button>
          <Button disabled>{g.buttons.disabled}</Button>
          <Button size="sm" variant="secondary">
            {g.buttons.small}
          </Button>
          <Tooltip content={g.buttons.iconOnly}>
            <Button variant="ghost" size="icon" aria-label={g.buttons.iconOnly}>
              <MoreHorizontal aria-hidden />
            </Button>
          </Tooltip>
        </div>
        <Rules items={[g.buttons.rule1, g.buttons.rule2]} />
      </Section>

      {/* STATUS */}
      <Section title={g.status.title} description={g.status.description}>
        <div className="flex flex-wrap gap-2">
          {TONES.map((tone) => (
            <StatusBadge key={tone} tone={tone} label={statusLabel[tone]} />
          ))}
        </div>
      </Section>

      {/* AVISO */}
      <Section title={g.alert.title} description={g.alert.description}>
        <div className="flex flex-col gap-3">
          <Alert tone="info">{g.alert.info}</Alert>
          <Alert tone="success">{g.alert.success}</Alert>
          <Alert tone="warning">{g.alert.warning}</Alert>
          <Alert tone="danger">{g.alert.danger}</Alert>
        </div>
        <Rules items={[g.alert.rule1]} />
      </Section>

      {/* AVISO DE CONEXÃO */}
      <Section title={g.connection.title} description={g.connection.description}>
        <div className="flex flex-col gap-3">
          <ConnectionNotice kind="offline" pending={3} />
          <ConnectionNotice kind="conflict" onDismiss={() => {}} />
          <ConnectionNotice kind="denied" onDismiss={() => {}} />
        </div>
        <Rules items={[g.connection.rule1, g.connection.rule2, g.connection.rule3]} />
      </Section>

      {/* INDICADORES */}
      <Section title={g.kpis.title} description={g.kpis.description}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(['success', 'info', 'warning', 'danger'] as Tone[]).map((tone, i) => (
            <StatCard
              key={tone}
              label={`${g.kpis.label} ${String.fromCharCode(65 + i)}`}
              value={formatNumber([128, 14, 3, 1][i])}
              tone={tone}
            />
          ))}
        </div>
      </Section>

      {/* BARRAS */}
      <Section title={g.barList.title} description={g.barList.description}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <BarList
            label={g.barList.sampleCount}
            empty={g.barList.empty}
            onSelect={(id) => setSampleBar((prev) => (prev === id ? null : id))}
            selectedId={sampleBar}
            items={(['conferencia', 'sanitizacaoValidacao', 'testesGrade', 'estoque'] as const).map((stage, i) => ({
              id: stage,
              label: t.lotes.stages[stage],
              value: [4, 7, 2, 0][i],
              valueLabel: formatNumber([4, 7, 2, 0][i]),
            }))}
          />
          <BarList
            label={g.barList.sampleTime}
            empty={g.barList.empty}
            targetLabel={g.barList.target}
            items={(['conferencia', 'sanitizacaoValidacao', 'testesGrade'] as const).map((stage, i) => ({
              id: stage,
              label: t.lotes.stages[stage],
              description: fill(g.barList.sampleLots, { count: formatNumber([12, 9, 5][i]) }),
              value: [90, 300, 200][i],
              valueLabel: formatDuration([90, 300, 200][i], t, { formatNumber }),
              target: [120, 240, 240][i],
              extra: <SlaBadge percent={[75, 125, 83][i]} />,
            }))}
          />
        </div>
        <Rules items={[g.barList.rule1, g.barList.rule2, g.barList.rule3, g.barList.rule4]} />
      </Section>

      {/* LISTA */}
      <Section id="guia-lista" title={g.list.title} description={g.list.description}>
        <SearchInput className="mb-4 max-w-sm" label={g.list.search} />
        <Table columns={columns} rows={ROWS} rowKey={(r) => String(r.n)} onRowClick={setOpenedRow} />
        <p className="mt-3 min-h-5 text-sm text-muted" aria-live="polite">
          {openedRow ? fill(g.list.opened, { code: sampleCode(openedRow) }) : ''}
        </p>
        <Rules items={[g.list.rule1, g.list.rule2, g.list.rule3, g.list.rule4, g.list.rule5]} />
      </Section>

      {/* LISTA COM FILTROS */}
      <Section title={g.fullList.title} description={g.fullList.description}>
        <div className="flex flex-col gap-4">
          <SearchInput className="w-full sm:max-w-sm" label={g.fullList.search} />
          <FilterBar
            active={sampleStatus !== ALL || !!sampleRange.from || !!sampleRange.to}
            onClear={() => {
              setSampleStatus(ALL)
              setSampleRange({ from: '', to: '' })
              setSamplePage(1)
            }}
          >
            <FilterSelect
              label={g.list.status}
              value={sampleStatus}
              onChange={(v) => {
                setSampleStatus(v)
                setSamplePage(1)
              }}
              options={TONES.map((tone) => ({ value: tone, label: statusLabel[tone] }))}
            />
            <DateRangeFilter
              label={g.list.date}
              from={sampleRange.from}
              to={sampleRange.to}
              onChange={(from, to) => {
                setSampleRange({ from, to })
                setSamplePage(1)
              }}
            />
          </FilterBar>
          <Table
            columns={sortableColumns}
            rows={fullPage.rows}
            rowKey={(r) => String(r.n)}
            sort={sampleSort}
            onSortChange={(next) => {
              setSampleSort(next)
              setSamplePage(1)
            }}
          />
          <Pagination
            total={fullRows.length}
            page={fullPage.current}
            pageSize={samplePageSize}
            onPageChange={setSamplePage}
            onPageSizeChange={(size) => {
              setSamplePageSize(size)
              setSamplePage(1)
            }}
          />
        </div>
        <Rules items={[g.fullList.rule1, g.fullList.rule2, g.fullList.rule3, g.fullList.rule4, g.fullList.rule5, g.fullList.rule6]} />
      </Section>

      {/* PÁGINA DE UM ITEM */}
      <Section title={g.itemPage.title} description={g.itemPage.description}>
        {(() => {
          const row = openedRow ?? ROWS[0]
          return (
            <div className="flex flex-col gap-4">
              <ItemHeader
                backLabel={g.itemPage.back}
                onBack={() => document.getElementById('guia-lista')?.scrollIntoView({ behavior: 'smooth' })}
                title={<span className="font-mono">{sampleCode(row)}</span>}
                subtitle={`${g.list.rowName} ${row.n}`}
                actions={
                  <>
                    <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden />}>
                      {g.buttons.secondary}
                    </Button>
                    <Button>{g.buttons.primary}</Button>
                  </>
                }
              />
              <Card>
                <CardHeader title={g.itemPage.detailsTitle} />
                <div className="p-5">
                  <DetailList
                    items={[
                      { label: g.list.code, value: <span className="font-mono">{sampleCode(row)}</span> },
                      { label: g.list.name, value: `${g.list.rowName} ${row.n}` },
                      { label: g.list.qty, value: formatNumber(row.qty) },
                      { label: g.list.status, value: <StatusBadge tone={row.tone} label={statusLabel[row.tone]} /> },
                      { label: g.itemPage.registeredAt, value: formatDateTime(row.date) },
                      { label: g.itemPage.empty },
                    ]}
                  />
                </div>
              </Card>
            </div>
          )
        })()}
        <Rules items={[g.itemPage.rule1, g.itemPage.rule2, g.itemPage.rule3, g.itemPage.rule4, g.itemPage.rule5]} />
      </Section>

      {/* ABAS */}
      <Section title={g.tabs.title} description={g.tabs.description}>
        <Tabs
          value={sampleTab}
          onChange={setSampleTab}
          label={g.tabs.label}
          items={[
            { value: '1', label: g.tabs.tab1, icon: <Info aria-hidden /> },
            { value: '2', label: g.tabs.tab2, icon: <Workflow aria-hidden /> },
          ]}
        >
          <TabPanel value="1">
            <p className="text-sm text-muted">{g.tabs.content1}</p>
          </TabPanel>
          <TabPanel value="2">
            <p className="text-sm text-muted">{g.tabs.content2}</p>
          </TabPanel>
        </Tabs>
        <Rules items={[g.tabs.rule1, g.tabs.rule2, g.tabs.rule3, g.tabs.rule4]} />
      </Section>

      {/* LINHA DO TEMPO */}
      <Section title={g.timeline.title} description={g.timeline.description}>
        <Timeline
          label={g.timeline.title}
          current={1}
          items={[
            { id: '1', title: g.steps.item1, description: g.timeline.sampleTime },
            { id: '2', title: g.steps.item2, description: g.timeline.sampleTime2 },
            { id: '3', title: g.steps.item3 },
          ]}
        />
        <Rules items={[g.timeline.rule1, g.timeline.rule2, g.timeline.rule3, g.timeline.rule4, g.timeline.rule5]} />
      </Section>

      {/* CRONÔMETRO */}
      <Section title={g.stopwatch.title} description={g.stopwatch.description}>
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">{g.stopwatch.running}:</span>
            <Stopwatch since={stopwatchSince} label={t.lotes.checkInTimer} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">{g.stopwatch.stopped}:</span>
            <Stopwatch since="2026-01-01T08:00:00Z" until="2026-01-01T08:04:12Z" label={t.lotes.checkInTimeTaken} />
          </div>
        </div>
        <Rules items={[g.stopwatch.rule1, g.stopwatch.rule2, g.stopwatch.rule3]} />
      </Section>

      {/* CAMPO DE BIPAR */}
      <Section title={g.scan.title} description={g.scan.description}>
        <ScanField
          kindLabel={g.scan.kind}
          kind={scanKind}
          onKindChange={setScanKind}
          kindOptions={[
            { value: '1', label: g.steps.item1 },
            { value: '2', label: g.steps.item2 },
            { value: '3', label: g.steps.item3 },
          ]}
          label={g.scan.label}
          value={scanValue}
          onValueChange={(v) => {
            setScanValue(v)
            setScanResult({})
          }}
          buttonLabel={g.scan.button}
          onSubmit={() =>
            setScanResult(
              !scanValue.trim()
                ? { error: g.scan.empty }
                : scanValue.trim().toUpperCase() === 'SN001'
                  ? { error: fill(g.scan.duplicate, { value: 'SN001' }) }
                  : { found: fill(g.scan.found, { value: scanValue.trim() }) },
            )
          }
          error={scanResult.error}
        />
        <p className="mt-2 min-h-5 text-sm text-success-ink" aria-live="polite">
          {scanResult.found ?? ''}
        </p>
        <Rules items={[g.scan.rule1, g.scan.rule2, g.scan.rule3, g.scan.rule4]} />
      </Section>

      {/* SIM OU NÃO */}
      <Section title={g.yesNo.title} description={g.yesNo.description}>
        <div className="flex max-w-md flex-col divide-y divide-border">
          <YesNoSwitch label={g.yesNo.q1} checked={sampleYesNo.q1} onChange={(on) => setSampleYesNo((p) => ({ ...p, q1: on }))} />
          {sampleYesNo.q1 && (
            <YesNoSwitch label={g.yesNo.q2} checked={sampleYesNo.q2} onChange={(on) => setSampleYesNo((p) => ({ ...p, q2: on }))} />
          )}
          {sampleYesNo.q1 && !sampleYesNo.q2 && (
            <YesNoSwitch label={g.yesNo.q3} checked={sampleYesNo.q3} onChange={(on) => setSampleYesNo((p) => ({ ...p, q3: on }))} />
          )}
        </div>
        <div className="mt-3 max-w-md border-t border-border pt-3">
          <p className="mb-1 text-sm font-semibold text-ink">{t.lotes.componentsTitle}</p>
          <YesNoSwitch label={g.yesNo.q4} checked={sampleYesNo.q4} onChange={(on) => setSampleYesNo((p) => ({ ...p, q4: on }))} />
        </div>
        <Rules items={[g.yesNo.rule1, g.yesNo.rule2, g.yesNo.rule3, g.yesNo.rule4]} />
      </Section>

      {/* SITUAÇÃO DO EQUIPAMENTO */}
      <Section title={g.flags.title} description={g.flags.description}>
        <div className="flex flex-wrap gap-2">
          {DEVICE_FLAGS.map((f) => (
            <StatusBadge key={f} tone={FLAG_TONE[f]} label={t.devices.flags[f]} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-ink">{t.lotes.colBlocks}:</span>
          <StatusBadge tone="warning" label={g.flags.blocksSample} />
          <StatusBadge tone="warning" label={g.flags.blocksSample2} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-ink">{t.lotes.colComponents}:</span>
          <StatusBadge tone="warning" label={g.flags.missingSample} />
          <span className="text-sm font-medium text-ink">{t.docs.colDocs}:</span>
          <StatusBadge tone="neutral" label={t.docs.notApplicable} />
        </div>
        <Rules items={[g.flags.rule1, g.flags.rule2, g.flags.rule3, g.flags.rule4, g.flags.rule5]} />
      </Section>

      {/* SITUAÇÃO NO ESTOQUE */}
      <Section title={g.stockStatus.title} description={g.stockStatus.description}>
        <div className="flex flex-wrap items-start gap-4">
          {STOCK_STATUSES.map((st) => (
            <span key={st} className="flex flex-col items-start gap-1">
              <StatusBadge tone={STOCK_STATUS_TONE[st]} label={t.stock.statuses[st]} />
              {st === 'saiu' && <span className="text-xs text-subtle">{t.stock.destinations[STOCK_DESTINATIONS[0]]}</span>}
            </span>
          ))}
        </div>
        <Rules items={[g.stockStatus.rule1, g.stockStatus.rule2, g.stockStatus.rule3]} />
      </Section>

      {/* SLA */}
      <Section title={g.sla.title} description={g.sla.description}>
        <div className="flex flex-wrap items-center gap-2">
          <SlaBadge percent={45} />
          <SlaBadge percent={92} />
          <SlaBadge percent={130} />
          <SlaBadge />
          <SlaBadge percent={60} paused />
          <StatusBadge tone="success" label={t.lotes.finished} />
        </div>
        <Rules items={[g.sla.rule1, g.sla.rule2, g.sla.rule3, g.sla.rule4, g.sla.rule5]} />
      </Section>

      {/* TRAVA */}
      <Section title={g.lockToggle.title} description={g.lockToggle.description}>
        <div className="flex flex-wrap items-center gap-3">
          <LockToggle locked={sampleLocked} onChange={setSampleLocked} hint={g.lockToggle.hint} />
          <Select
            label={g.lockToggle.field}
            value={sampleLockedValue}
            onChange={setSampleLockedValue}
            options={[
              { value: '1', label: g.steps.item1 },
              { value: '2', label: g.steps.item2 },
              { value: '3', label: g.steps.item3 },
            ]}
            disabled={sampleLocked}
          />
        </div>
        <Rules items={[g.lockToggle.rule1, g.lockToggle.rule2, g.lockToggle.rule3]} />
      </Section>

      {/* HISTÓRICO (AUDITORIA) */}
      <Section title={g.audit.title} description={g.audit.description}>
        <Table<{ id: string }>
          columns={[
            { key: 'when', header: t.audit.colWhen, kind: 'date', render: () => formatDateTime(new Date('2026-12-06T14:32:00-03:00')) },
            {
              key: 'who',
              header: t.audit.colWho,
              kind: 'text',
              render: () => (
                <span className="flex flex-col">
                  <span className="font-medium">{t.roles.admin}</span>
                  <span className="font-mono text-xs text-subtle">admin</span>
                </span>
              ),
            },
            { key: 'where', header: t.audit.colWhere, kind: 'text', render: () => t.pages.usuarios.title },
            { key: 'action', header: t.audit.colAction, kind: 'text', render: () => <span className="block min-w-48">{fill(t.audit.actions.userRole, { target: g.audit.sampleTarget })}</span> },
            {
              key: 'before',
              header: t.audit.colBefore,
              kind: 'text',
              render: () => <ChangeList side="before" items={[{ label: t.audit.fields.cargo, value: t.roles.tecnico }]} />,
            },
            {
              key: 'after',
              header: t.audit.colAfter,
              kind: 'text',
              render: () => <ChangeList side="after" items={[{ label: t.audit.fields.cargo, value: t.roles.leitura }]} />,
            },
          ]}
          rows={[{ id: 'sample' }]}
          rowKey={(r) => r.id}
        />
        <Rules items={[g.audit.rule1, g.audit.rule2, g.audit.rule3]} />
      </Section>

      {/* FORMULÁRIO */}
      <Section title={g.form.title} description={g.form.description}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label={g.form.required} placeholder={g.form.placeholder} required />
          <Field label={g.form.withHint} placeholder={g.form.placeholder} hint={g.form.hint} />
          <Field label={g.form.withError} defaultValue="—" error={g.form.error} />
          <Field label={g.form.password} type="password" defaultValue="exemplo123" autoComplete="off" />
          <Field label={g.form.date} type="date" defaultValue={todayISO()} max={todayISO()} />
          <Field
            label={g.form.autoFormat}
            hint={g.form.autoFormatHint}
            value={sampleModel}
            onChange={(e) => setSampleModel(e.target.value)}
            onBlur={() => setSampleModel((v) => formatDeviceField('modelo', v))}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <div className="mt-4 flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">{t.users.role}</span>
          <SegmentedControl<BuiltinCargo>
            label={t.users.role}
            value={sampleRole}
            onChange={setSampleRole}
            options={BUILTIN_CARGOS.map((r) => ({ value: r, label: t.roles[r] }))}
            className="w-full max-w-md"
          />
        </div>
        <div className="mt-4">
          <LocalizedFields label={g.form.localized} value={sampleName} onChange={setSampleName} required hint={t.dispositivos.nameHint} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label={g.form.time} type="time" defaultValue="08:00" />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink" aria-hidden>
              {g.form.duration}
            </span>
            <DurationInput<'hours' | 'days'>
              label={g.form.duration}
              value={sampleDuration.value}
              onValueChange={(value) => setSampleDuration((p) => ({ ...p, value }))}
              unit={sampleDuration.unit}
              onUnitChange={(unit) => setSampleDuration((p) => ({ ...p, unit }))}
              unitLabel={fill(t.sla.unitOf, { name: g.form.duration })}
              units={[
                { value: 'hours', label: t.sla.unitHours },
                { value: 'days', label: t.sla.unitDays },
              ]}
              placeholder={t.sla.noTargetPlaceholder}
            />
          </div>
          <DayMonthInput
            label={g.form.dayMonth}
            day={sampleDayMonth.day}
            month={sampleDayMonth.month}
            onChange={(day, month) => setSampleDayMonth({ day, month })}
          />
        </div>
        <div className="mt-4 flex flex-col items-start gap-1.5">
          <span className="text-sm font-medium text-ink">{g.form.select}</span>
          <Select<BuiltinCargo>
            label={g.form.select}
            value={sampleRole}
            onChange={setSampleRole}
            options={BUILTIN_CARGOS.map((r) => ({ value: r, label: t.roles[r] }))}
          />
        </div>
        <Rules
          items={[g.form.rule1, g.form.rule2, g.form.rule3, g.form.rule4, g.form.rule5, g.form.rule6, g.form.rule7, g.form.rule8, g.form.rule9, g.form.rule10]}
        />
      </Section>

      {/* PERMISSÕES POR MÓDULO */}
      <Section title={g.permissions.title} description={g.permissions.description}>
        <div className="flex max-w-2xl flex-col gap-3">
          <AccessMatrix<'a' | 'b'>
            rows={[
              { id: 'a', label: g.permissions.sampleA, icon: <Users aria-hidden /> },
              { id: 'b', label: g.permissions.sampleB, icon: <Palette aria-hidden />, viewOnly: true },
            ]}
            value={sampleAccess}
            onChange={(id, access) => setSampleAccess((prev) => ({ ...prev, [id]: access }))}
          />
          <Alert tone="info">{t.cargos.adminLocked}</Alert>
          <AccessMatrix<'a' | 'b'>
            rows={[
              { id: 'a', label: g.permissions.sampleA, icon: <Users aria-hidden /> },
              { id: 'b', label: g.permissions.sampleB, icon: <Palette aria-hidden />, viewOnly: true },
            ]}
            value={{ a: 'edit', b: 'view' }}
            onChange={() => {}}
            disabled
          />
        </div>
        <div className="mt-6 flex max-w-2xl flex-col gap-2">
          <div>
            <p className="text-sm font-medium text-ink">{t.cargos.actionsTitle}</p>
            <p className="text-xs text-subtle">{t.cargos.actionsHint}</p>
          </div>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {(['a', 'b'] as const).map((id) => (
              <li key={id} className="px-4 py-3">
                <Checkbox
                  checked={sampleActions[id]}
                  onChange={(on) => setSampleActions((prev) => ({ ...prev, [id]: on }))}
                  label={id === 'a' ? g.permissions.actionA : g.permissions.actionB}
                  description={g.permissions.actionHint}
                />
              </li>
            ))}
          </ul>
        </div>
        <Rules items={[g.permissions.rule1, g.permissions.rule2, g.permissions.rule3, g.permissions.rule4]} />
      </Section>

      {/* DICA E MENU SUSPENSO */}
      <Section title={g.overlays.title} description={g.overlays.description}>
        <div className="flex flex-wrap items-center gap-3">
          <Tooltip content={g.overlays.tooltipText}>
            <Button variant="secondary" icon={<MousePointerClick className="size-4" aria-hidden />}>
              {g.overlays.tooltipTrigger}
            </Button>
          </Tooltip>
          <Menu>
            <MenuTrigger asChild>
              <Button variant="secondary">{g.overlays.menuTrigger}</Button>
            </MenuTrigger>
            <MenuContent align="start">
              <MenuItem icon={<Plus aria-hidden />}>{g.overlays.menuItem1}</MenuItem>
              <MenuItem icon={<Download aria-hidden />}>{g.overlays.menuItem2}</MenuItem>
              <MenuSeparator />
              <MenuItem tone="danger" icon={<Trash2 aria-hidden />}>
                {g.buttons.danger}
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
        <Rules items={[g.overlays.rule1, g.overlays.rule2]} />
      </Section>

      {/* IMPORTAR ARQUIVO */}
      <Section title={g.fileImport.title} description={g.fileImport.description}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FileDrop label={g.fileImport.label} hint={g.fileImport.hint} accept=".xlsx" onFile={() => {}} />
          <FileDrop
            label={g.fileImport.label}
            hint={g.fileImport.hint}
            accept=".xlsx"
            onFile={() => {}}
            error={t.categoriasClientes.fileInvalid}
          />
        </div>
        <div className="mt-4 max-w-xl">
          <FileCard
            name={g.fileImport.fileName}
            meta={fill(t.categoriasClientes.fileMeta, {
              size: `${formatNumber(12)} KB`,
              date: formatDateTime(new Date(2026, 11, 5, 10, 30)),
            })}
            actions={
              <FilePickButton accept=".xlsx" onFile={() => {}} icon={<RefreshCw className="size-4" aria-hidden />}>
                {g.fileImport.replace}
              </FilePickButton>
            }
          />
        </div>
        <Rules items={[g.fileImport.rule1, g.fileImport.rule2, g.fileImport.rule3, g.fileImport.rule4]} />
      </Section>

      {/* PARTE BLOQUEADA */}
      <Section title={g.lockedSection.title} description={g.lockedSection.description}>
        <div className="max-w-xl">
          <LockedSection title={g.lockedSection.sampleTitle} message={g.lockedSection.sampleMessage} />
        </div>
        <Rules items={[g.lockedSection.rule1, g.lockedSection.rule2]} />
      </Section>

      {/* ESCOLHA DE GRADE */}
      <Section title={g.gradePicker.title} description={g.gradePicker.description}>
        <div
          className="max-w-sm"
          // teclas 1 a 6 escolhem, como na janela de gradear
          onKeyDown={(e) => {
            const grade = GRADES[Number(e.key) - 1]
            if (grade && !e.ctrlKey && !e.metaKey && !e.altKey) setSampleGrade(grade)
          }}
        >
          <div className="mb-0.5 -mt-1.5 flex items-center gap-1">
            <p className="text-sm font-medium text-ink">{t.grading.choose}</p>
            <GradeHelp />
          </div>
          <GradePicker label={t.grading.gradeLabel} options={GRADES} value={sampleGrade} onChange={setSampleGrade} />
        </div>
        <Rules items={[g.gradePicker.rule1, g.gradePicker.rule2, g.gradePicker.rule3, g.gradePicker.rule4]} />
      </Section>

      {/* AJUDA (?) */}
      <Section title={g.helpPopover.title} description={g.helpPopover.description}>
        <div className="flex items-center gap-1">
          <p className="text-sm font-medium text-ink">{t.grading.choose}</p>
          <GradeHelp />
        </div>
        <Rules items={[g.helpPopover.rule1, g.helpPopover.rule2, g.helpPopover.rule3, g.helpPopover.rule4]} />
      </Section>

      {/* ETIQUETA DO EQUIPAMENTO */}
      <Section title={g.deviceLabel.title} description={g.deviceLabel.description}>
        <div className="inline-block rounded-lg border border-border">
          <DeviceLabel
            code="CV49S93"
            lines={['Dell Latitude 5420', fill(t.label.lot, { code: 'TESTE-01' })]}
            size={DEFAULT_LABEL_SIZE}
            qrLabel="CV49S93"
          />
        </div>
        <Rules items={[g.deviceLabel.rule1, g.deviceLabel.rule2, g.deviceLabel.rule3]} />
      </Section>

      {/* FOLHA DO PALLET */}
      <Section title={g.palletSheet.title} description={g.palletSheet.description}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink">{t.stock.print.identification}</span>
            <PalletSheetPreview label={t.stock.print.identification}>
              <PalletSheet code="DW-0001" qrValue={palletUrl('DW-0001')} qrLabel="DW-0001" caption={t.stock.print.caption} />
            </PalletSheetPreview>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink">{t.stock.print.withSummary}</span>
            <PalletSheetPreview label={t.stock.print.withSummary}>
              <PalletSheet
                code="DW-0001"
                qrValue={palletUrl('DW-0001')}
                qrLabel="DW-0001"
                caption={t.stock.print.caption}
                summary={{
                  title: t.stock.print.summaryTitle,
                  empty: t.stock.print.empty,
                  lines: [
                    { count: formatNumber(24), label: g.palletSheet.sample1 },
                    { count: formatNumber(30), label: g.palletSheet.sample2 },
                    { count: formatNumber(30), label: g.palletSheet.sample3 },
                    { count: formatNumber(8), label: g.palletSheet.sample4 },
                  ],
                }}
              />
            </PalletSheetPreview>
          </div>
        </div>
        <Rules items={[g.palletSheet.rule1, g.palletSheet.rule2, g.palletSheet.rule3]} />
      </Section>

      {/* LEITOR DE QR CODE */}
      <Section title={g.qrScanner.title} description={g.qrScanner.description}>
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={<ScanQrCode className="size-5" aria-hidden />} onClick={() => setSampleQr(true)}>
            {g.qrScanner.sample}
          </Button>
          {sampleQrText && <StatusBadge tone="success" label={sampleQrText} />}
        </div>
        <Dialog open={sampleQr} onOpenChange={setSampleQr}>
          {sampleQr && (
            <DialogContent title={t.photos.scanTitle} description={t.photos.scanDescription} closeLabel={t.versions.close}>
              <QrScanner
                onResult={(text) => {
                  setSampleQrText(text)
                  setSampleQr(false)
                }}
                label={t.photos.cameraLabel}
                startingText={t.photos.cameraStarting}
                hint={t.photos.cameraHint}
                deniedText={t.photos.cameraDenied}
                unavailableText={t.photos.cameraUnavailable}
              />
            </DialogContent>
          )}
        </Dialog>
        <Rules items={[g.qrScanner.rule1, g.qrScanner.rule2, g.qrScanner.rule3]} />
      </Section>

      {/* ASSOCIAÇÃO DE COLUNAS */}
      <Section title={g.columnMapper.title} description={g.columnMapper.description}>
        <div className="max-w-3xl">
          <MappingEditor columns={SAMPLE_SHEET_COLUMNS} mapping={sampleMapping} onChange={setSampleMapping} empty={t.sheets.mapEmpty} />
        </div>
        <Rules items={[g.columnMapper.rule1, g.columnMapper.rule2, g.columnMapper.rule3, g.columnMapper.rule4]} />
      </Section>

      {/* VISUALIZADOR DE FOTO */}
      <Section title={g.imageViewer.title} description={g.imageViewer.description}>
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-subtle">{g.imageViewer.sample}</p>
          <button
            type="button"
            onClick={() => setSampleViewer(true)}
            aria-label={`${t.imageViewer.sampleAlt}. ${viewer.openText}`}
            className="relative block w-48 cursor-zoom-in overflow-hidden rounded-lg border border-border bg-neutral-soft p-4 focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none"
          >
            <img src="/brand/simbolo-512.png" alt="" className="mx-auto size-32 object-contain" />
          </button>
          <ImageViewer
            open={sampleViewer}
            onOpenChange={setSampleViewer}
            src="/brand/simbolo-512.png"
            alt={t.imageViewer.sampleAlt}
            title={t.imageViewer.sampleTitle}
            labels={viewer.labels}
            formatZoom={viewer.formatZoom}
          />
        </div>
        <Rules items={[g.imageViewer.rule1, g.imageViewer.rule2, g.imageViewer.rule3]} />
      </Section>

      {/* ESPAÇO DE FOTO */}
      <Section title={g.photoSlot.title} description={g.photoSlot.description}>
        <div className="grid max-w-3xl grid-cols-1 gap-4 md:grid-cols-2">
          <PhotoSlot
            number={1}
            title={t.photos.slot1Mac}
            photoAlt={fill(t.photos.photoAlt, { n: '1', serial: 'CV49S93' })}
            src={samplePhoto}
            onPick={(file) =>
              setSamplePhoto((prev) => {
                if (prev) URL.revokeObjectURL(prev)
                return URL.createObjectURL(file)
              })
            }
            takeText={t.photos.take}
            retakeText={t.photos.retake}
            doneText={t.photos.taken}
            zoom={viewer}
          >
            <p>{t.photos.slot1MacHint}</p>
            <CommandList
              items={[
                { command: 'ioreg -l | grep IOPlatformSerialNumber', caption: t.photos.cmdSerial },
                { command: 'sysctl -n machdep.cpu.brand_string', caption: t.photos.cmdCpu },
                { command: 'sysctl hw.memsize', caption: t.photos.cmdRam },
              ]}
            />
          </PhotoSlot>
          <PhotoSlot
            number={2}
            title={t.photos.slot2Bios}
            photoAlt={fill(t.photos.photoAlt, { n: '2', serial: 'CV49S93' })}
            onPick={() => undefined}
            takeText={t.photos.take}
            retakeText={t.photos.retake}
            doneText={t.photos.taken}
            error={t.photos.saveError}
            zoom={viewer}
          />
        </div>
        <Rules items={[g.photoSlot.rule1, g.photoSlot.rule2, g.photoSlot.rule3, g.photoSlot.rule5, g.photoSlot.rule4]} />
      </Section>

      {/* CRONÔMETROS EM ANDAMENTO */}
      <Section title={g.timerList.title} description={g.timerList.description}>
        <div className="max-w-2xl">
          <TimerList
            items={sampleTimers.map((x) => ({
              id: x.id,
              title: x.id,
              subtitle: g.timerList.sampleTitle,
              by: g.timerList.sampleBy,
              since: x.since,
              timerLabel: fill(t.timer.timerLabel, { serial: x.id }),
              stopLabel: fill(t.timer.stopLabel, { serial: x.id }),
            }))}
            stopText={t.timer.stop}
            onStop={(id) => setSampleTimers((prev) => prev.filter((x) => x.id !== id))}
            empty={t.timer.runningEmpty}
          />
        </div>
        <Rules items={[g.timerList.rule1, g.timerList.rule2, g.timerList.rule3]} />
      </Section>

      {/* LISTA DE MARCAÇÃO */}
      <Section title={g.checkList.title} description={g.checkList.description}>
        <div className="max-w-3xl">
          <CheckList
            searchLabel={g.checkList.search}
            items={[
              { id: 'A', badge: 'A', label: g.checkList.item1, description: g.checkList.group },
              { id: 'B', badge: 'B', label: g.checkList.item2, description: g.checkList.group },
              { id: 'C', badge: 'C', label: g.checkList.item3 },
              { id: 'D', badge: 'D', label: g.checkList.item4 },
            ]}
            value={sampleChecks}
            onChange={setSampleChecks}
          />
        </div>
        <Rules items={[g.checkList.rule1, g.checkList.rule2, g.checkList.rule3]} />
      </Section>

      {/* ESCOLHA DE ETAPAS */}
      <Section title={g.stagePicker.title} description={g.stagePicker.description}>
        <div className="max-w-3xl">
          <StagePicker<ProcessingStage>
            label={t.lotes.stagesLabel}
            hint={g.stagePicker.hint}
            items={stagePickerItems(t)}
            value={sampleStages}
            onChange={setSampleStages}
          />
        </div>
        <Rules items={[g.stagePicker.rule1, g.stagePicker.rule2, g.stagePicker.rule3, g.stagePicker.rule4]} />
      </Section>

      {/* LISTA DE ETAPAS */}
      <Section title={g.steps.title} description={g.steps.description}>
        <div className="grid max-w-3xl grid-cols-1 gap-4">
          <StepList
            items={sampleSteps.map((id) => ({
              id,
              title: g.steps[`item${id}` as 'item1' | 'item2' | 'item3'],
              description: fill(t.categoriasClientes.presetColumnsCount, { count: formatNumber(Number(id) * 4) }),
            }))}
            empty={g.steps.empty}
            onMove={(id, dir) =>
              setSampleSteps((prev) => {
                const i = prev.indexOf(id)
                const next = [...prev]
                ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
                return next
              })
            }
            onEdit={() => {}}
            onRemove={() => {}}
          />
          <StepList
            items={[{ id: '1', title: g.steps.item1, description: fill(t.categoriasClientes.presetColumnsCount, { count: formatNumber(4) }) }]}
            empty={g.steps.empty}
            onEdit={() => {}}
            readOnly
          />
          <StepList items={[]} empty={g.steps.empty} />
        </div>
        <Rules items={[g.steps.rule1, g.steps.rule2, g.steps.rule3, g.steps.rule4]} />
      </Section>

      {/* QUADRO DE MARCAÇÃO */}
      <Section title={g.checkMatrix.title} description={g.checkMatrix.description}>
        <div className="max-w-3xl">
          <CheckMatrix
            rowHeader={g.checkMatrix.rowHeader}
            rows={[
              { id: 'A', badge: 'A', label: g.checkList.item1, description: g.checkList.group },
              { id: 'B', badge: 'B', label: g.checkList.item2, description: g.checkList.group },
              { id: 'C', badge: 'C', label: g.checkList.item3 },
              { id: 'D', badge: 'D', label: g.checkList.item4 },
            ]}
            columns={[
              { id: '1', label: g.steps.item1, note: t.categoriasClientes.presetColumnsOne },
              { id: '2', label: g.steps.item2, note: fill(t.categoriasClientes.presetColumnsCount, { count: formatNumber(3) }) },
              { id: '3', label: g.steps.item3, note: fill(t.categoriasClientes.presetColumnsCount, { count: formatNumber(2) }) },
            ]}
            value={{ '1': ['B'], '2': ['A', 'B', 'C'], '3': ['A', 'B'] }}
          />
        </div>
        <Rules items={[g.checkMatrix.rule1, g.checkMatrix.rule2, g.checkMatrix.rule3, g.checkMatrix.rule4]} />
      </Section>

      {/* JANELA (MODAL) */}
      <Section title={g.dialog.title} description={g.dialog.description}>
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">{g.dialog.trigger}</Button>
            </DialogTrigger>
            <DialogContent title={g.dialog.sampleTitle} description={g.dialog.sampleDescription} closeLabel={t.versions.close}>
              <p className="text-sm text-muted">{g.dialog.sampleBody}</p>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary" icon={<Trash2 className="size-4" aria-hidden />}>
                {g.dialog.confirmTrigger}
              </Button>
            </DialogTrigger>
            <DialogContent size="confirm" title={t.users.removeTitle} closeLabel={t.versions.close}>
              <p className="text-sm text-muted">{g.dialog.confirmText}</p>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="secondary">{t.common.cancel}</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />}>
                    {g.buttons.danger}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog
            open={guardedOpen}
            onOpenChange={(open) => {
              if (open) setGuardedSince(new Date().toISOString())
              setGuardedOpen(open)
            }}
          >
            <DialogTrigger asChild>
              <Button variant="secondary">{g.dialog.guardedTrigger}</Button>
            </DialogTrigger>
            <DialogContent
              title={g.dialog.guardedTitle}
              description={g.dialog.sampleDescription}
              closeLabel={t.versions.close}
              onCloseRequest={() => setGuardedConfirm(true)}
              headerExtra={<Stopwatch since={guardedSince} label={t.lotes.checkInTimer} />}
            >
              <p className="text-sm text-muted">{g.dialog.guardedBody}</p>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setGuardedConfirm(true)}>
                  {t.common.cancel}
                </Button>
                <DialogClose asChild>
                  <Button>{t.lotes.saveDevice}</Button>
                </DialogClose>
              </DialogFooter>
              <Dialog open={guardedConfirm} onOpenChange={setGuardedConfirm}>
                <DialogContent size="confirm" title={g.dialog.guardedConfirmTitle} closeLabel={t.versions.close}>
                  <p className="text-sm text-muted">{g.dialog.guardedConfirmText}</p>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="secondary">{g.dialog.guardedKeep}</Button>
                    </DialogClose>
                    <Button
                      variant="danger"
                      onClick={() => {
                        setGuardedConfirm(false)
                        setGuardedOpen(false)
                      }}
                    >
                      {g.dialog.guardedDiscard}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </DialogContent>
          </Dialog>
        </div>
        <Rules items={[g.dialog.rule1, g.dialog.rule2, g.dialog.rule3, g.dialog.rule4, g.dialog.rule5, g.dialog.rule6]} />
      </Section>

      {/* TEMA E IDIOMA (FORA DO MENU) */}
      <Section title={g.preferences.title} description={g.preferences.description}>
        <div className="flex flex-wrap items-center gap-3">
          <ThemeSwitch />
          <LanguageSelect />
        </div>
        <Rules items={[g.preferences.rule1, g.preferences.rule2]} />
      </Section>

      {/* MENU DO PERFIL */}
      <Section title={g.profileMenu.title} description={g.profileMenu.description}>
        <div className="w-72 rounded-xl border border-border bg-surface p-1.5 text-sm shadow-pop" aria-hidden>
          <div className="flex items-center gap-3 px-2.5 py-2">
            <Avatar login="Maria Souza" />
            <div>
              <p className="text-xs text-subtle">{t.profile.signedInAs}</p>
              <p className="font-semibold text-ink">Maria Souza</p>
              <p className="text-xs text-subtle">
                <span className="font-mono">maria.souza</span> · {t.roles.tecnico}
              </p>
            </div>
          </div>
          <div className="-mx-1.5 my-1.5 h-px bg-border" />
          <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-subtle">{t.profile.theme}</p>
          <div className="mx-1 grid grid-cols-3 gap-1 rounded-lg bg-neutral-soft p-1 text-xs font-medium">
            <span className="flex h-8 items-center justify-center gap-1.5 rounded-md bg-surface text-ink shadow-card">
              <Sun className="size-3.5" /> {t.profile.themeLight}
            </span>
            <span className="flex h-8 items-center justify-center gap-1.5 text-muted">
              <Moon className="size-3.5" /> {t.profile.themeDark}
            </span>
            <span className="flex h-8 items-center justify-center gap-1.5 text-muted">
              <Monitor className="size-3.5" /> {t.profile.themeSystem}
            </span>
          </div>
          <div className="mt-1.5 flex h-9 items-center gap-2.5 rounded-lg px-2.5">
            <span className="flex-1 text-ink">{t.profile.language}</span>
            <span className="flex items-center gap-1">
              {LANGUAGES.map((l) => (
                <Flag key={l} lang={l} />
              ))}
            </span>
          </div>
          <div className="-mx-1.5 my-1.5 h-px bg-border" />
          <div className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-danger-ink">
            <LogOut className="size-4 text-danger" /> {t.profile.logout}
          </div>
        </div>
        <Rules items={[g.profileMenu.rule1, g.profileMenu.rule2, g.profileMenu.rule3]} />
      </Section>

      {/* TELA DE ENTRADA */}
      <Section title={g.loginScreen.title} description={g.loginScreen.description}>
        <div className="max-w-xs rounded-xl border border-border bg-canvas p-5" aria-hidden>
          <div className="mb-3 flex justify-end gap-1.5">
            <span className="flex h-6 items-center gap-1 rounded-md border border-border bg-neutral-soft px-1.5 text-subtle">
              <Sun className="size-3" />
              <Moon className="size-3" />
              <Monitor className="size-3" />
            </span>
            <span className="flex h-6 items-center rounded-md border border-border bg-surface px-1.5">
              <Flag lang="pt-BR" className="h-3" />
            </span>
          </div>
          <div className="mb-4 flex flex-col items-center gap-1">
            <Logo variant="completo" className="h-9" />
            <p className="text-xs font-semibold text-muted">{APP_NAME}</p>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
            <p className="text-sm font-semibold text-ink">{t.login.title}</p>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink">{t.login.login}</span>
              <span className="h-8 rounded-md border border-border-strong bg-surface" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink">{t.login.password}</span>
              <span className="flex h-8 items-center justify-end rounded-md border border-border-strong bg-surface px-2 text-subtle">
                <Eye className="size-3.5" aria-hidden />
              </span>
            </div>
            <span className="flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-semibold text-white">
              <LogIn className="size-3.5" /> {t.login.submit}
            </span>
          </div>
        </div>
        <Rules items={[g.loginScreen.rule1, g.loginScreen.rule2]} />
      </Section>
    </div>
  )
}
