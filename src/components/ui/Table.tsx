import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

/**
 * Lista padrão do sistema. Tipos de coluna:
 *   code   → código/ID em fonte monoespaçada
 *   text   → texto comum
 *   date   → data/hora, números alinhados
 *   number → quantidade, alinhada à direita
 *   status → selo de status (StatusBadge)
 *   actions → botão ⋯ com as ações da linha, alinhado à direita
 *
 * Tela estreita (celular): a lista rola para o lado e a coluna de ações
 * fica presa à direita, sempre à vista.
 */
export type ColumnKind = 'code' | 'text' | 'date' | 'number' | 'status' | 'actions'

export interface Column<Row> {
  key: string
  header: string
  kind?: ColumnKind
  render: (row: Row) => ReactNode
}

const cellByKind: Record<ColumnKind, string> = {
  code: 'font-mono text-xs text-ink',
  text: 'text-ink',
  date: 'tabular-nums text-muted whitespace-nowrap',
  number: 'tabular-nums text-ink text-right',
  status: '',
  actions: 'sticky right-0 w-px bg-surface py-1.5 text-right group-hover:bg-canvas',
}

interface TableProps<Row> {
  columns: Column<Row>[]
  rows: Row[]
  rowKey: (row: Row) => string
  empty?: string
}

export function Table<Row>({ columns, rows, rowKey, empty }: TableProps<Row>) {
  const { t } = useI18n()
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="bg-canvas text-xs font-medium text-subtle">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  'px-4 py-3 whitespace-nowrap',
                  (c.kind === 'number' || c.kind === 'actions') && 'text-right',
                  c.kind === 'actions' && 'sticky right-0 bg-canvas',
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-subtle">
                {empty ?? t.table.empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="group hover:bg-canvas">
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-3', cellByKind[c.kind ?? 'text'])}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
