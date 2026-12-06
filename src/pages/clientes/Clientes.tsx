import { MoreHorizontal, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { LockToggle } from '../../components/ui/LockToggle'
import { SearchInput } from '../../components/ui/SearchInput'
import { Select } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { useClientes, type Cliente } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { ClienteFormDialog } from './ClienteFormDialog'
import { DeleteClienteDialog } from './DeleteClienteDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; cliente: Cliente } | { kind: 'delete'; cliente: Cliente } | null

/** Busca sem diferença de maiúsculas e acentos. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface ClientesProps {
  /** Cargo com permissão Editar; só Ver = lista sem cadastrar nem alterar. */
  editable: boolean
}

/** Cadastros › Clientes: nome e categoria de cada cliente. */
export function Clientes({ editable }: ClientesProps) {
  const { t, lang } = useI18n()
  const { clientes, categories, categoryLabel, setCategory, setActive } = useClientes()
  const c = t.clientes
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>(null)
  // trava da categoria: vem travada sempre que a tela abre
  const [locked, setLocked] = useState(true)

  const rows = useMemo(() => {
    const q = plain(query.trim())
    return clientes
      .filter((x) => !q || plain(x.name).includes(q) || plain(categoryLabel(x.categoryId)).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, lang))
  }, [clientes, query, lang, categoryLabel])

  const close = () => setDialog(null)

  // sem permissão de editar, a coluna Ações nem aparece
  const allColumns: (Column<Cliente> | false)[] = [
    { key: 'name', header: c.colName, kind: 'text', render: (x) => <span className="block min-w-36 font-medium">{x.name}</span> },
    {
      key: 'category',
      header: c.colCategory,
      kind: 'text',
      render: (x) =>
        editable ? (
          <Select
            label={fill(c.categoryOf, { name: x.name })}
            value={x.categoryId}
            onChange={(categoryId) => setCategory(x.id, categoryId)}
            options={categories.map((cat) => ({ value: cat.id, label: categoryLabel(cat.id) }))}
            disabled={locked}
          />
        ) : (
          categoryLabel(x.categoryId)
        ),
    },
    {
      key: 'status',
      header: c.colStatus,
      kind: 'status',
      render: (x) => <StatusBadge tone={x.active ? 'success' : 'neutral'} label={x.active ? c.active : c.inactive} />,
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(c.rowActions, { name: x.name })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', cliente: x })}>
              {c.edit}
            </MenuItem>
            <MenuItem
              icon={x.active ? <PowerOff aria-hidden /> : <Power aria-hidden />}
              onSelect={() => setActive(x.id, !x.active)}
            >
              {x.active ? c.deactivate : c.activate}
            </MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog({ kind: 'delete', cliente: x })}>
              {c.remove}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((col): col is Column<Cliente> => col !== false)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput className="w-full max-w-sm" label={c.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        {editable && (
          <div className="flex flex-wrap gap-2">
            <LockToggle locked={locked} onChange={setLocked} hint={c.lockHint} />
            <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
              {c.new}
            </Button>
          </div>
        )}
      </div>

      <Table columns={columns} rows={rows} rowKey={(x) => x.id} empty={c.empty} />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <ClienteFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <ClienteFormDialog key={dialog.cliente.id} cliente={dialog.cliente} onDone={close} />}
        {dialog?.kind === 'delete' && <DeleteClienteDialog key={dialog.cliente.id} cliente={dialog.cliente} onDone={close} />}
      </Dialog>
    </div>
  )
}
