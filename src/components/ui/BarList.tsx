import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface BarListItem {
  id: string
  label: string
  /** Texto pequeno embaixo do nome (ex.: quantos lotes entraram na conta). */
  description?: string
  value: number
  /** Valor escrito na ponta (ex.: "3 lotes", "2 h 10 min"). */
  valueLabel: string
  /** Meta na mesma unidade do valor: aparece como um traço fino sobre a barra. */
  target?: number
  /** Algo ao lado do valor (ex.: selo do SLA). */
  extra?: ReactNode
}

interface BarListProps {
  items: BarListItem[]
  /** Nome da lista para leitores de tela (ex.: "Lotes por etapa"). */
  label: string
  /** Texto da legenda do traço de meta (aparece só se algum item tiver meta). */
  targetLabel?: string
  /** Linha clicável (ex.: abrir os lotes da etapa); a escolhida fica marcada. */
  onSelect?: (id: string) => void
  selectedId?: string | null
  /** Texto quando não há nada para mostrar. */
  empty: string
}

/**
 * Barras horizontais: comparar quantidades ou tempos entre itens com nome (etapas,
 * técnicos, grades, problemas). Uma cor só (azul claro = informação), a barra cresce
 * da esquerda e o valor fica escrito na ponta — a cor nunca é a única forma de ler.
 * A meta, quando há, é um traço fino; o status (dentro/fora da meta) vai no selo ao lado.
 * Em espaço estreito (celular, cartão pela metade), a barra desce para baixo do nome. Nome comprido quebra a linha, nunca é cortado.
 */
export function BarList({ items, label, targetLabel, onSelect, selectedId, empty }: BarListProps) {
  if (items.length === 0) {
    return <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-subtle">{empty}</p>
  }
  const max = Math.max(1, ...items.map((i) => Math.max(i.value, i.target ?? 0)))
  const hasTarget = items.some((i) => i.target !== undefined)

  return (
    <div className="@container flex flex-col gap-2">
      <ul aria-label={label} className="flex flex-col">
        {items.map((item) => {
          const width = `${Math.max(0, Math.min(100, (item.value / max) * 100))}%`
          const content = (
            <>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium break-words text-ink">{item.label}</span>
                {item.description && <span className="text-xs break-words text-subtle">{item.description}</span>}
              </span>
              <span className="relative col-span-2 h-3 rounded-full bg-neutral-soft @lg:col-span-1" aria-hidden>
                {item.value > 0 && <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-info" style={{ width }} />}
                {item.target !== undefined && (
                  <span
                    className="absolute -inset-y-1 w-0.5 rounded-full bg-ink"
                    style={{ left: `calc(${Math.min(100, (item.target / max) * 100)}% - 1px)` }}
                  />
                )}
              </span>
              <span className="col-start-2 row-start-1 flex items-center justify-end gap-2 text-right @lg:col-start-3">
                <span className="text-sm whitespace-nowrap text-ink tabular-nums">{item.valueLabel}</span>
                {item.extra}
              </span>
            </>
          )
          const row = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-2 py-2 @lg:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)_auto]'
          return (
            <li key={item.id}>
              {onSelect ? (
                <button
                  type="button"
                  aria-pressed={selectedId === item.id}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    row,
                    'w-full rounded-lg text-left transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                    selectedId === item.id && 'bg-primary-soft hover:bg-primary-soft',
                  )}
                >
                  {content}
                </button>
              ) : (
                <div className={row}>{content}</div>
              )}
            </li>
          )
        })}
      </ul>
      {hasTarget && targetLabel && (
        <p className="flex items-center gap-2 px-2 text-xs text-subtle">
          <span className="h-3 w-0.5 rounded-full bg-ink" aria-hidden />
          {targetLabel}
        </p>
      )}
    </div>
  )
}
