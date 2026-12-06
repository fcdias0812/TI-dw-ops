import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import type { Lote, ResponsiblePeriod } from '../../data/lotes-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

type Row = ResponsiblePeriod & { n: number }

/** Janela só de consulta: quem foi responsável pelo lote e em qual período. */
export function ResponsibleHistoryDialog({ lote }: { lote: Lote }) {
  const { t, formatDateTime, formatNumber } = useI18n()
  const { users } = useUsers()
  const l = t.lotes
  const rows: Row[] = lote.responsibles.map((p, i) => ({ ...p, n: i + 1 }))

  const columns: Column<Row>[] = [
    { key: 'n', header: '#', kind: 'number', render: (p) => formatNumber(p.n) },
    {
      key: 'person',
      header: l.colPerson,
      kind: 'text',
      render: (p) => <span className="block min-w-32 font-medium">{users.find((u) => u.id === p.userId)?.name ?? p.userName}</span>,
    },
    { key: 'from', header: l.colFrom, kind: 'date', render: (p) => formatDateTime(new Date(p.from)) },
    {
      key: 'to',
      header: l.colTo,
      kind: 'date',
      render: (p) => (p.to ? formatDateTime(new Date(p.to)) : <StatusBadge tone="info" label={l.current} />),
    },
  ]

  return (
    <DialogContent
      title={l.historyTitle}
      description={fill(l.historyDescription, { code: lote.code })}
      closeLabel={t.versions.close}
    >
      <Table columns={columns} rows={rows} rowKey={(p) => `${p.n}`} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.versions.close}</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}
