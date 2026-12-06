export interface TimelineItem {
  id: string
  title: string
  /** Detalhe curto embaixo do nome. */
  description?: string
}

/**
 * Linha do tempo: estágios em ordem, do primeiro ao último (ex.: processamento
 * do lote). Cada um tem o número num círculo, ligados por uma linha vertical.
 * Só consulta. Vertical em todos os tamanhos de tela.
 */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && <span className="absolute top-8 bottom-0 left-3.5 w-px -translate-x-1/2 bg-border-strong" aria-hidden />}
            <span
              className="relative flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-xs font-semibold text-muted"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <p className="text-sm font-medium break-words text-ink">{item.title}</p>
              {item.description && <p className="text-xs text-subtle">{item.description}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
