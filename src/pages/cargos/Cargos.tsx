import { Eye, Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { SearchInput } from '../../components/ui/SearchInput'
import { Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { useCargos, type Cargo } from '../../data/cargos-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { CargoFormDialog } from './CargoFormDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; cargo: Cargo } | null

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface CargosProps {
  /** Cargo com permissão Editar; só Ver = consulta das permissões, sem alterar. */
  editable: boolean
}

/** Administração › Cargos: cargos e o que cada um pode ver/editar em cada módulo. */
export function Cargos({ editable }: CargosProps) {
  const { t, formatNumber } = useI18n()
  const { cargos, labelOf } = useCargos()
  const { users } = useUsers()
  const { user: me } = useAuth()
  const c = t.cargos
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>(null)

  const rows = useMemo(() => {
    const q = plain(query.trim())
    return cargos.filter((x) => !q || plain(labelOf(x.id)).includes(q))
  }, [cargos, query, labelOf])

  const close = () => setDialog(null)

  const columns: Column<Cargo>[] = [
    {
      key: 'name',
      header: c.colName,
      kind: 'text',
      render: (x) => (
        <span className="font-medium">
          {labelOf(x.id)}
          {x.id === me?.role && <span className="ml-1.5 text-xs font-normal text-subtle">({t.common.you})</span>}
        </span>
      ),
    },
    {
      key: 'users',
      header: c.colUsers,
      kind: 'number',
      render: (x) => formatNumber(users.filter((u) => u.role === x.id).length),
    },
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => {
        const label = fill(editable ? c.rowEdit : c.rowView, { name: labelOf(x.id) })
        return (
          <Tooltip content={editable ? c.edit : c.view}>
            <Button variant="ghost" size="icon" aria-label={label} onClick={() => setDialog({ kind: 'edit', cargo: x })}>
              {editable ? <Pencil aria-hidden /> : <Eye aria-hidden />}
            </Button>
          </Tooltip>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput className="w-full max-w-sm" label={c.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {c.new}
          </Button>
        )}
      </div>

      <Table columns={columns} rows={rows} rowKey={(x) => x.id} empty={c.empty} />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <CargoFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && (
          <CargoFormDialog key={dialog.cargo.id} cargo={dialog.cargo} readOnly={!editable} onDone={close} />
        )}
      </Dialog>
    </div>
  )
}
