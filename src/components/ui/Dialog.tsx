import { X } from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Janela (modal) padrão. Sempre tem título e botão X; fecha com Esc ou
 * clicando fora; o fundo escurece. Teclado e leitor de tela funcionam sozinhos.
 * Largura única para todas as janelas (até 768 px; no celular, a tela menos as
 * margens), com folga para configurações grandes; o que passar da altura rola
 * dentro da janela.
 */
export const Dialog = D.Root
export const DialogTrigger = D.Trigger
export const DialogClose = D.Close

interface DialogContentProps {
  title: string
  description?: string
  /** Rótulo do botão X (leitores de tela). */
  closeLabel: string
  children: ReactNode
  className?: string
}

export function DialogContent({ title, description, closeLabel, children, className }: DialogContentProps) {
  return (
    <D.Portal>
      <D.Overlay className="animate-fade fixed inset-0 z-50 bg-black/50" />
      <D.Content
        // ao abrir, o cursor vai para o primeiro campo (se houver), e não para o botão X
        onOpenAutoFocus={(e) => {
          const field = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
            'input:not([disabled]), textarea:not([disabled])',
          )
          if (field) {
            e.preventDefault()
            field.focus()
          }
        }}
        className={cn(
          'animate-pop fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[calc(100vw-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col',
          'rounded-2xl border border-border bg-surface text-ink shadow-pop focus:outline-none',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <D.Title className="text-lg font-semibold text-ink">{title}</D.Title>
            {description ? (
              <D.Description className="mt-0.5 text-sm text-subtle">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          <D.Close
            aria-label={closeLabel}
            className="-mr-2 rounded-lg p-1.5 text-subtle transition-colors hover:bg-neutral-soft hover:text-ink"
          >
            <X className="size-5" aria-hidden />
          </D.Close>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </D.Content>
    </D.Portal>
  )
}

/** Rodapé com os botões da janela: secundário à esquerda, ação principal (ou vermelha) à direita. */
export function DialogFooter({ children }: { children: ReactNode }) {
  return <div className="-mx-6 mt-6 -mb-5 flex justify-end gap-2 border-t border-border px-6 py-4">{children}</div>
}
