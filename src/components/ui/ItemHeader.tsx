import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'

interface ItemHeaderProps {
  /** Texto do botão de voltar (ex.: "Voltar para Lotes"). */
  backLabel: string
  onBack: () => void
  /** Nome ou código do item. */
  title: ReactNode
  subtitle?: ReactNode
  /** Botões de ação do item (ficam à direita; no celular, embaixo do título). */
  actions?: ReactNode
  /** Leva o foco para o título ao abrir a página (quem usa teclado ou leitor de tela sabe onde está). */
  focusTitle?: boolean
}

/**
 * Topo da página de um item (ex.: um lote): voltar para a lista, título do item
 * e as ações dele.
 */
export function ItemHeader({ backLabel, onBack, title, subtitle, actions, focusTitle }: ItemHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) titleRef.current?.focus({ preventScroll: true })
  }, [focusTitle])

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />} onClick={onBack} className="-ml-2">
          {backLabel}
        </Button>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 ref={titleRef} tabIndex={-1} className="text-xl font-semibold break-words text-ink focus:outline-none">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">{actions}</div>}
      </div>
    </div>
  )
}
