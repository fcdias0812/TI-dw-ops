import { CircleHelp } from 'lucide-react'
import { Popover as P } from 'radix-ui'
import { useEffect, useRef, useState, type ReactNode } from 'react'

interface HelpPopoverProps {
  /** Nome do botão para leitores de tela (ex.: "Ver o que cada grade quer dizer"). */
  label: string
  /** Título dentro da caixa. */
  title?: string
  children: ReactNode
}

/**
 * Ponto de interrogação ao lado de um campo: ao passar o mouse (ou tocar, no celular)
 * abre uma caixa com a explicação, que pode ser grande (ex.: tabela). Clicar deixa a
 * caixa aberta até clicar fora ou apertar Esc; sem clicar, ela fecha quando o mouse sai.
 */
export function HelpPopover({ label, title, children }: HelpPopoverProps) {
  const [open, setOpen] = useState(false)
  // aberta pelo mouse (fecha quando ele sai) ou fixada por clique / toque / teclado
  const byHover = useRef(false)
  const closeTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  function hoverIn() {
    window.clearTimeout(closeTimer.current)
    if (!open) {
      byHover.current = true
      setOpen(true)
    }
  }

  function hoverOut() {
    if (!byHover.current) return
    window.clearTimeout(closeTimer.current)
    // tempo para levar o mouse do botão até a caixa
    closeTimer.current = window.setTimeout(() => setOpen(false), 200)
  }

  return (
    <P.Root
      open={open}
      onOpenChange={(next) => {
        byHover.current = false
        setOpen(next)
      }}
    >
      <P.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          onPointerEnter={(e) => e.pointerType === 'mouse' && hoverIn()}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hoverOut()}
          onClick={(e) => {
            // aberta pelo mouse: o clique fixa a caixa em vez de fechar
            if (open && byHover.current) {
              e.preventDefault()
              byHover.current = false
              window.clearTimeout(closeTimer.current)
            }
          }}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-subtle transition-colors hover:bg-primary-soft hover:text-primary focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none data-[state=open]:text-primary"
        >
          <CircleHelp className="size-5" aria-hidden />
        </button>
      </P.Trigger>
      <P.Portal>
        <P.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onPointerEnter={(e) => e.pointerType === 'mouse' && window.clearTimeout(closeTimer.current)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hoverOut()}
          // abrir pelo mouse não tira o cursor de onde está
          onOpenAutoFocus={(e) => byHover.current && e.preventDefault()}
          className="animate-pop z-50 flex max-h-[min(var(--radix-popover-content-available-height),36rem)] w-[min(var(--radix-popover-content-available-width),46rem)] flex-col gap-3 overflow-auto rounded-xl border border-border bg-surface p-4 text-sm text-ink shadow-pop outline-none"
        >
          {title && <p className="font-semibold text-ink">{title}</p>}
          {children}
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}
