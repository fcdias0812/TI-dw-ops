import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import type { SortState } from '../../lib/list'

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
 *
 * Linha clicável (`onRowClick`): clicar em qualquer parte da linha abre o item.
 * Botões, menus e campos dentro da linha continuam fazendo só a ação deles, e
 * selecionar texto (arrastando ou com dois cliques) não abre.
 * Pelo teclado, o item abre pelo RowLink (o código ou nome em azul).
 *
 * Ordenação (`sort` + `onSortChange`, colunas com `sortValue`): clicar no
 * título ordena por aquela coluna; clicar de novo inverte. A seta mostra a
 * ordem atual. Quem ordena as linhas é a tela, com `sortRows` (antes de
 * dividir em páginas), de lib/list.
 */
export type ColumnKind = 'code' | 'text' | 'date' | 'number' | 'status' | 'actions'

export interface Column<Row> {
  key: string
  header: string
  kind?: ColumnKind
  render: (row: Row) => ReactNode
  /** Valor usado para ordenar (texto, número ou data ISO). Sem = coluna não ordena. */
  sortValue?: (row: Row) => string | number
}

const cellByKind: Record<ColumnKind, string> = {
  code: 'font-mono text-xs text-ink whitespace-nowrap',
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
  /** Linha clicável: abre o item (ex.: a página do lote). */
  onRowClick?: (row: Row) => void
  /** Ordem atual e o que fazer ao clicar num título (colunas com `sortValue`). */
  sort?: SortState | null
  onSortChange?: (sort: SortState) => void
}

/** Elementos que têm ação própria dentro da linha (não abrem o item). */
const INTERACTIVE = 'button, a, input, select, textarea, label, [role="combobox"], [role="checkbox"]'

/** O clique na linha vale? Não vale em botão/menu/campo. */
function isRowClick(e: MouseEvent<HTMLTableRowElement>) {
  const target = e.target as HTMLElement
  // menus abertos ficam fora da linha (portal), mas o clique ainda "sobe" até ela no React
  if (!e.currentTarget.contains(target)) return false
  const own = target.closest(INTERACTIVE)
  return !(own && e.currentTarget.contains(own))
}

const hasSelection = () => !!window.getSelection()?.toString()

/**
 * Espera um instante antes de abrir: se vier o segundo clique (dois cliques
 * para selecionar uma palavra) ou houver texto selecionado, não abre.
 */
const OPEN_DELAY_MS = 250

/** Código ou nome em azul que abre o item da linha (também pelo teclado). */
export function RowLink({
  children,
  onClick,
  label,
  ...rest
}: {
  children: ReactNode
  onClick: () => void
  label?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'className' | 'type'>) {
  return (
    <button
      {...rest}
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded text-left font-medium text-primary underline-offset-2 hover:underline focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none"
    >
      {children}
    </button>
  )
}

export function Table<Row>({ columns, rows, rowKey, empty, onRowClick, sort, onSortChange }: TableProps<Row>) {
  const { t } = useI18n()
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function handleRowClick(e: MouseEvent<HTMLTableRowElement>, row: Row) {
    window.clearTimeout(timer.current)
    if (!onRowClick || e.detail > 1 || !isRowClick(e) || hasSelection()) return
    timer.current = window.setTimeout(() => {
      if (!hasSelection()) onRowClick(row)
    }, OPEN_DELAY_MS)
  }

  return (
    <div className="relative overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="bg-canvas text-xs font-medium text-subtle">
          <tr>
            {columns.map((c) => {
              const sortable = !!(c.sortValue && onSortChange)
              const active = sortable && sort?.key === c.key
              const Icon = !active ? ArrowUpDown : sort?.dir === 'asc' ? ArrowUp : ArrowDown
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort?.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn(
                    'px-4 py-3 whitespace-nowrap',
                    (c.kind === 'number' || c.kind === 'actions') && 'text-right',
                    c.kind === 'actions' && 'sticky right-0 bg-canvas',
                    sortable && 'py-1.5',
                  )}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => onSortChange?.({ key: c.key, dir: active && sort?.dir === 'asc' ? 'desc' : 'asc' })}
                      className={cn(
                        '-mx-2 inline-flex h-8 items-center gap-1 rounded-md px-2 font-medium transition-colors hover:bg-neutral-soft hover:text-ink',
                        'focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none',
                        active && 'text-ink',
                        c.kind === 'number' && 'flex-row-reverse',
                      )}
                    >
                      {c.header}
                      <Icon className={cn('size-3.5', !active && 'opacity-50')} aria-hidden />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              )
            })}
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
              <tr
                key={rowKey(row)}
                className={cn('group hover:bg-canvas', onRowClick && 'cursor-pointer')}
                onClick={onRowClick ? (e) => handleRowClick(e, row) : undefined}
              >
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
