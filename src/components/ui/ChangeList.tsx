import { cn } from '../../lib/cn'

export interface ChangeItem {
  /** Campo que mudou (ex.: "Cargo"). */
  label: string
  /** Valor naquele momento, em poucas palavras. */
  value: string
}

interface ChangeListProps {
  items: ChangeItem[]
  /** before = como era (texto apagado); after = como ficou (texto em destaque). */
  side: 'before' | 'after'
}

/** Resumo "campo: valor" das colunas Antes e Depois da auditoria. Sem valor, mostra "—". */
export function ChangeList({ items, side }: ChangeListProps) {
  if (items.length === 0) return <span className="text-subtle">—</span>
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item, i) => (
        // valor longo (ex.: lista de colunas) quebra linha em vez de esticar a tabela sem fim
        <li key={i} className="max-w-sm min-w-56 break-words">
          <span className="text-subtle">{item.label}:</span>{' '}
          <span className={cn(side === 'before' ? 'text-muted' : 'font-medium text-ink')}>{item.value}</span>
        </li>
      ))}
    </ul>
  )
}
