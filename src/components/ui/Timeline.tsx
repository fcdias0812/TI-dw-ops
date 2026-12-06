import { useEffect, useRef, useState } from 'react'

export interface TimelineItem {
  id: string
  title: string
  /** Detalhe curto embaixo do nome. */
  description?: string
}

interface TimelineProps {
  items: TimelineItem[]
  /** Nome da linha do tempo para leitor de tela (ex.: "Linha do tempo"). Usado quando ela rola para o lado. */
  label: string
}

/**
 * Linha do tempo: estágios em ordem, da esquerda para a direita (ex.:
 * processamento do lote). Cada um tem o número num círculo, ligado ao próximo
 * por uma linha horizontal, com o nome embaixo. Só consulta. Se não couber
 * (ex.: no celular), rola para o lado; aí recebe foco para rolar com as setas.
 */
export function Timeline({ items, label }: TimelineProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const [scrollable, setScrollable] = useState(false)

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const check = () => setScrollable(el.scrollWidth > el.clientWidth + 1)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={scroller}
      className="overflow-x-auto rounded-lg pb-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      {...(scrollable ? { tabIndex: 0, role: 'region', 'aria-label': label } : {})}
    >
      <ol className="flex">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <li key={item.id} className="relative flex min-w-24 flex-1 basis-0 flex-col items-center px-1 text-center">
              {!last && <span className="absolute top-3.5 left-1/2 h-px w-full bg-border-strong" aria-hidden />}
              <span
                className="relative flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-xs font-semibold text-muted"
                aria-hidden
              >
                {index + 1}
              </span>
              <p className="mt-2 text-sm font-medium break-words text-ink">{item.title}</p>
              {item.description && <p className="text-xs text-subtle">{item.description}</p>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
