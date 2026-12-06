import { useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { ChangeList } from '../../components/ui/ChangeList'
import { SearchInput } from '../../components/ui/SearchInput'
import { Table, type Column } from '../../components/ui/Table'
import { useAudit, type AuditEntry } from '../../data/audit-context'
import { useI18n } from '../../i18n/context'
import { actionLabel, describeChanges, whereLabel } from './format'

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/**
 * Administração › Auditoria: tudo o que foi feito no sistema, do mais recente
 * para o mais antigo. Só consulta — nada aqui é alterado nem apagado.
 */
export function Auditoria() {
  const { t, lang, formatDateTime, formatDate } = useI18n()
  const { entries } = useAudit()
  const a = t.audit
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const q = plain(query.trim())
    if (!q) return entries
    return entries.filter((e) =>
      plain([e.actorName, e.actorLogin, e.target ?? '', actionLabel(e, t), whereLabel(e, t)].join(' ')).includes(q),
    )
  }, [entries, query, t])

  const columns: Column<AuditEntry>[] = [
    { key: 'when', header: a.colWhen, kind: 'date', render: (e) => formatDateTime(new Date(e.at)) },
    {
      key: 'who',
      header: a.colWho,
      kind: 'text',
      render: (e) => (
        <span className="flex flex-col">
          <span className="font-medium whitespace-nowrap">{e.actorName}</span>
          <span className="font-mono text-xs text-subtle">{e.actorLogin}</span>
        </span>
      ),
    },
    { key: 'where', header: a.colWhere, kind: 'text', render: (e) => whereLabel(e, t) },
    { key: 'action', header: a.colAction, kind: 'text', render: (e) => <span className="block min-w-48">{actionLabel(e, t)}</span> },
    {
      key: 'before',
      header: a.colBefore,
      kind: 'text',
      render: (e) => <ChangeList side="before" items={describeChanges(e.changes, 'before', t, { formatDateTime, formatDate, lang })} />,
    },
    {
      key: 'after',
      header: a.colAfter,
      kind: 'text',
      render: (e) => <ChangeList side="after" items={describeChanges(e.changes, 'after', t, { formatDateTime, formatDate, lang })} />,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">{a.note}</Alert>
      <SearchInput className="w-full max-w-sm" label={a.search} value={query} onChange={(e) => setQuery(e.target.value)} />
      <Table columns={columns} rows={rows} rowKey={(e) => e.id} empty={a.empty} />
    </div>
  )
}
