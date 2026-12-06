import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { nameIn } from '../../data/devices-context'
import { dateOnly } from '../../data/lotes-context'
import { useSla, type Holiday } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { holidayDate } from '../../lib/business-time'
import { todayISO } from '../../lib/dates'
import { fill } from '../../lib/fill'
import { sortRows, type SortState } from '../../lib/list'
import { describeHoliday } from './describe'
import { HolidayFormDialog } from './HolidayFormDialog'
import { RemoveDialog } from './RemoveDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; holiday: Holiday } | { kind: 'delete'; holiday: Holiday } | null

/** Aba Feriados: dias sem expediente (nacionais, estaduais, pontos facultativos e da empresa). */
export function SlaFeriados({ editable }: { editable: boolean }) {
  const i18n = useI18n()
  const { t, lang, formatDate } = i18n
  const { holidays, removeHoliday } = useSla()
  const s = t.sla
  const [dialog, setDialog] = useState<DialogState>(null)
  const [sort, setSort] = useState<SortState | null>({ key: 'thisYear', dir: 'asc' })
  const close = () => setDialog(null)
  const year = Number(todayISO().slice(0, 4))
  const name = (h: Holiday) => nameIn(h.name, lang)

  const allColumns: (Column<Holiday> | false)[] = [
    {
      key: 'name',
      header: s.colHoliday,
      kind: 'text',
      render: (h) => (
        <span className="block min-w-48">
          {editable ? (
            <RowLink label={fill(s.editHoliday, { name: name(h) })} onClick={() => setDialog({ kind: 'edit', holiday: h })}>
              {name(h)}
            </RowLink>
          ) : (
            <span className="font-medium">{name(h)}</span>
          )}
        </span>
      ),
      sortValue: name,
    },
    { key: 'scope', header: s.colScope, kind: 'text', render: (h) => s.scopes[h.scope], sortValue: (h) => s.scopes[h.scope] },
    {
      key: 'when',
      header: s.colWhen,
      kind: 'text',
      render: (h) => <span className="block min-w-40 text-muted">{describeHoliday(h.rule, t, i18n)}</span>,
    },
    {
      key: 'thisYear',
      header: fill(s.colThisYear, { year: String(year) }),
      kind: 'date',
      render: (h) => {
        const day = holidayDate(h.rule, year)
        return day ? formatDate(dateOnly(day)) : '—'
      },
      // data única de outro ano vai para o fim
      sortValue: (h) => holidayDate(h.rule, year) ?? `9999-${h.rule.kind === 'date' ? h.rule.date : ''}`,
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (h) => (
        <Menu>
          <Tooltip content={t.common.actions}>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={fill(s.holidayActions, { name: name(h) })}>
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
          </Tooltip>
          <MenuContent>
            <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', holiday: h })}>
              {s.edit}
            </MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog({ kind: 'delete', holiday: h })}>
              {s.remove}
            </MenuItem>
          </MenuContent>
        </Menu>
      ),
    },
  ]
  const columns = allColumns.filter((c): c is Column<Holiday> => c !== false)
  const rows = sortRows(holidays, columns, sort, lang)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">{s.holidaysNote}</p>
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {s.newHoliday}
          </Button>
        )}
      </div>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(h) => h.id}
        empty={s.holidaysEmpty}
        onRowClick={editable ? (h) => setDialog({ kind: 'edit', holiday: h }) : undefined}
        sort={sort}
        onSortChange={setSort}
      />
      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <HolidayFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <HolidayFormDialog key={dialog.holiday.id} holiday={dialog.holiday} onDone={close} />}
        {dialog?.kind === 'delete' && (
          <RemoveDialog
            title={s.removeHolidayTitle}
            message={fill(s.removeHolidayConfirm, { name: name(dialog.holiday) })}
            onConfirm={() => removeHoliday(dialog.holiday.id).ok && close()}
          />
        )}
      </Dialog>
    </div>
  )
}
