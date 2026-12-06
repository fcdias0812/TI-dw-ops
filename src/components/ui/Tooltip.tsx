import { Tooltip as T } from 'radix-ui'
import type { ReactNode } from 'react'

/** Envolve o app uma vez; controla o atraso das dicas. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <T.Provider delayDuration={250} skipDelayDuration={150}>
      {children}
    </T.Provider>
  )
}

interface TooltipProps {
  content: ReactNode
  children: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  /** Quando false, a dica não aparece (ex.: menu expandido, o texto já está visível). */
  enabled?: boolean
}

/** Dica escura com seta, ao passar o mouse ou focar pelo teclado. Só texto curto. */
export function Tooltip({ content, children, side = 'top', enabled = true }: TooltipProps) {
  if (!enabled) return <>{children}</>
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={10}
          className="animate-pop z-50 rounded-lg bg-tooltip px-3 py-1.5 text-xs font-semibold text-tooltip-ink shadow-pop select-none"
        >
          {content}
          <T.Arrow className="fill-tooltip" width={10} height={5} />
        </T.Content>
      </T.Portal>
    </T.Root>
  )
}
