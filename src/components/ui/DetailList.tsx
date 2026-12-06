import type { ReactNode } from 'react'

export interface DetailItem {
  label: string
  /** Valor; vazio mostra "—". */
  value?: ReactNode
  /** Detalhe curto embaixo do valor (ex.: "desde 06/12/2026, 09:54"). */
  hint?: ReactNode
}

/**
 * Dados de um item em pares rótulo → valor (ex.: dados do lote).
 * Uma coluna no celular, duas a partir do tablet.
 */
export function DetailList({ items }: { items: DetailItem[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium text-subtle">{item.label}</dt>
          <dd className="mt-0.5 text-sm font-medium break-words text-ink">
            {item.value === undefined || item.value === null || item.value === '' ? '—' : item.value}
          </dd>
          {item.hint && <dd className="text-xs text-subtle">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}
