import { MoreHorizontal, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { nameIn, useDevices, type DeviceType } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { sortRows, type SortState } from '../../lib/list'
import { DeleteTipoDialog } from './DeleteDialogs'
import { TipoFormDialog } from './TipoFormDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; tipo: DeviceType } | { kind: 'delete'; tipo: DeviceType } | null

/** Busca sem diferença de maiúsculas e acentos. */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Aba Categorias: o que se recebe, as informações e as perguntas de cada uma. */
export function Tipos({ editable }: { editable: boolean }) {
  const { t, lang, formatNumber } = useI18n()
  const { types, setTypeActive } = useDevices()
  const p = t.dispositivos
  const d = t.devices
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>(null)
  const [sort, setSort] = useState<SortState | null>(null)
  const close = () => setDialog(null)
  const name = (x: DeviceType) => nameIn(x.name, lang)

  const filtered = useMemo(() => {
    const q = plain(query.trim())
    // busca no nome em qualquer idioma
    return types.filter((x) => !q || Object.values(x.name).some((n) => n && plain(n).includes(q)))
  }, [types, query])

  const allColumns: (Column<DeviceType> | false)[] = [
    {
      key: 'name',
      header: p.colName,
      kind: 'text',
      render: (x) =>
        editable ? (
          <RowLink label={fill(p.editType, { name: name(x) })} onClick={() => setDialog({ kind: 'edit', tipo: x })}>
            {name(x)}
          </RowLink>
        ) : (
          <span className="font-medium">{name(x)}</span>
        ),
      sortValue: name,
    },
    {
      key: 'fields',
      header: p.colFields,
      kind: 'text',
      render: (x) => <span className="block min-w-40 text-muted">{x.fields.map((f) => d.fields[f]).join(', ')}</span>,
    },
    {
      key: 'questions',
      header: p.colQuestions,
      kind: 'number',
      render: (x) => (x.questions.length === 0 ? <span className="text-subtle">—</span> : formatNumber(x.questions.length)),
      sortValue: (x) => x.questions.length,
    },
    {
      key: 'status',
      header: p.colStatus,
      kind: 'status',
      render: (x) => <StatusBadge tone={x.active ? 'success' : 'neutral'} label={x.active ? p.active : p.inactive} />,
      sortValue: (x) => (x.active ? 0 : 1),
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(p.typeActions, { name: name(x) })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', tipo: x })}>
              {p.edit}
            </MenuItem>
            <MenuItem icon={x.active ? <PowerOff aria-hidden /> : <Power aria-hidden />} onSelect={() => setTypeActive(x.id, !x.active)}>
              {x.active ? p.deactivate : p.activate}
            </MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog({ kind: 'delete', tipo: x })}>
              {p.remove}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((col): col is Column<DeviceType> => col !== false)
  const rows = sortRows(filtered, columns, sort, lang)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput className="w-full max-w-sm" label={p.searchTypes} value={query} onChange={(e) => setQuery(e.target.value)} />
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {p.newType}
          </Button>
        )}
      </div>

      <Table
        columns={columns}
        rows={rows}
        rowKey={(x) => x.id}
        empty={p.typesEmpty}
        onRowClick={editable ? (x) => setDialog({ kind: 'edit', tipo: x }) : undefined}
        sort={sort}
        onSortChange={setSort}
      />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <TipoFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <TipoFormDialog key={dialog.tipo.id} tipo={dialog.tipo} onDone={close} />}
        {dialog?.kind === 'delete' && <DeleteTipoDialog key={dialog.tipo.id} tipo={dialog.tipo} onDone={close} />}
      </Dialog>
    </div>
  )
}
