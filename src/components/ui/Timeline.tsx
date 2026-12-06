import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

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
  /** Posição da etapa atual (0 = primeira); as de antes ficam concluídas. Sem = nenhuma marcada. */
  current?: number
  /** Todas concluídas (ex.: lote finalizado). */
  finished?: boolean
}

/**
 * Linha do tempo: estágios em ordem, da esquerda para a direita (ex.:
 * processamento do lote). Cada um tem o número num círculo, ligado ao próximo
 * por uma linha horizontal, com o nome embaixo. A etapa atual fica em azul
 * claro (em andamento), com o texto "Etapa atual"; as que já passaram ficam
 * em verde, com ✓ (concluídas). Só consulta. Se não couber
 * (ex.: no celular), rola para o lado; aí recebe foco para rolar com as setas.
 */
export function Timeline({ items, label, current, finished }: TimelineProps) {
  const { t } = useI18n()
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
          const isCurrent = !finished && index === current
          const isDone = finished || (current !== undefined && index < current)
          return (
            <li
              key={item.id}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative flex min-w-24 flex-1 basis-0 flex-col items-center px-1 pt-1.5 text-center"
            >
              {!last && (
                <span
                  className={cn('absolute top-5 left-1/2 h-px w-full', isDone ? 'bg-success' : 'bg-border-strong')}
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  'relative flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                  isCurrent
                    ? 'border-info bg-info-soft text-info-ink ring-4 ring-info-soft'
                    : isDone
                      ? 'border-success bg-success text-white'
                      : 'border-border-strong bg-surface text-muted',
                )}
                aria-hidden
              >
                {isDone ? <Check className="size-4" strokeWidth={3} /> : index + 1}
              </span>
              <p className={cn('mt-2 text-sm font-medium break-words', isCurrent ? 'text-info-ink' : 'text-ink')}>{item.title}</p>
              {isCurrent && <p className="text-xs font-medium text-info-ink">{t.common.currentStage}</p>}
              {isDone && <p className="text-xs font-medium text-success-ink">{t.common.doneStage}</p>}
              {item.description && <p className="text-xs text-subtle">{item.description}</p>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
