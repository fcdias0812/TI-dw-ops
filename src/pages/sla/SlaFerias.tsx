import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { nameIn } from '../../data/devices-context'
import { useSla, type Vacation } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { sortRows, type SortState } from '../../lib/list'
import { describeVacation } from './describe'
import { RemoveDialog } from './RemoveDialog'
import { VacationFormDialog } from './VacationFormDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; vacation: Vacation } | { kind: 'delete'; vacation: Vacation } | null

/** Aba Férias: férias coletivas da empresa inteira (dias sem expediente). */
export function SlaFerias({ editable }: { editable: boolean }) {
  const i18n = useI18n()
  const { t, lang } = i18n
  const { vacations, removeVacation } = useSla()
  const s = t.sla
  const [dialog, setDialog] = useState<DialogState>(null)
  const [sort, setSort] = useState<SortState | null>({ key: 'name', dir: 'asc' })
  const close = () => setDialog(null)
  const name = (v: Vacation) => nameIn(v.name, lang)

  const allColumns: (Column<Vacation> | false)[] = [
    {
      key: 'name',
      header: s.colVacation,
      kind: 'text',
      render: (v) => (
        <span className="block min-w-32">
          {editable ? (
            <RowLink label={fill(s.editVacation, { name: name(v) })} onClick={() => setDialog({ kind: 'edit', vacation: v })}>
              {name(v)}
            </RowLink>
          ) : (
            <span className="font-medium">{name(v)}</span>
          )}
        </span>
      ),
      sortValue: name,
    },
    {
      key: 'period',
      header: s.colPeriod,
      kind: 'text',
      render: (v) => <span className="block min-w-40 text-muted">{describeVacation(v.rule, t, i18n)}</span>,
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (v) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(s.vacationActions, { name: name(v) })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', vacation: v })}>
              {s.edit}
            </MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog({ kind: 'delete', vacation: v })}>
              {s.remove}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((c): c is Column<Vacation> => c !== false)
  const rows = sortRows(vacations, columns, sort, lang)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">{s.vacationsNote}</p>
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {s.newVacation}
          </Button>
        )}
      </div>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(v) => v.id}
        empty={s.vacationsEmpty}
        onRowClick={editable ? (v) => setDialog({ kind: 'edit', vacation: v }) : undefined}
        sort={sort}
        onSortChange={setSort}
      />
      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <VacationFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <VacationFormDialog key={dialog.vacation.id} vacation={dialog.vacation} onDone={close} />}
        {dialog?.kind === 'delete' && (
          <RemoveDialog
            title={s.removeVacationTitle}
            message={fill(s.removeVacationConfirm, { name: name(dialog.vacation) })}
            onConfirm={() => removeVacation(dialog.vacation.id).ok && close()}
          />
        )}
      </Dialog>
    </div>
  )
}
