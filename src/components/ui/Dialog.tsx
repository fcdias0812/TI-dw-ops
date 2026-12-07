import { X } from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Janela (modal) padrão. Sempre tem título e botão X; fecha com Esc ou
 * clicando fora; o fundo escurece. Teclado e leitor de tela funcionam sozinhos.
 * Janela protegida (`onCloseRequest`, ex.: conferência com tempo contando):
 * clicar fora não faz nada, e Esc, X e Cancelar pedem para confirmar antes de
 * fechar (quem usa abre a confirmação em onCloseRequest).
 * No topo, ao lado do X, pode vir um item curto (`headerExtra`, ex.: o cronômetro da conferência).
 * Dois tamanhos (no celular, os dois ocupam a tela menos as margens; o que
 * passar da altura rola dentro da janela):
 *   default → até 768 px: cadastros, edições e configurações
 *   confirm → até 512 px: confirmações curtas (excluir, redefinir senha)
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
  /** default = cadastro/edição (até 768 px); confirm = confirmação curta (até 512 px). */
  size?: 'default' | 'confirm'
  className?: string
  /** Janela protegida: clicar fora não fecha; Esc e X chamam esta função (que pede confirmação). */
  onCloseRequest?: () => void
  /** Item curto no topo, ao lado do X (ex.: cronômetro). */
  headerExtra?: ReactNode
  /**
   * Ao abrir, o cursor vai para o primeiro campo (padrão). false = não vai (ex.: janela da
   * câmera, para o teclado do celular não abrir por cima da imagem).
   */
  focusField?: boolean
}

export function DialogContent({
  title,
  description,
  closeLabel,
  children,
  size = 'default',
  className,
  onCloseRequest,
  headerExtra,
  focusField = true,
}: DialogContentProps) {
  const closeClass = '-mr-2 rounded-lg p-1.5 text-subtle transition-colors hover:bg-neutral-soft hover:text-ink'
  return (
    <D.Portal>
      <D.Overlay className="animate-fade fixed inset-0 z-50 bg-black/50" />
      <D.Content
        onInteractOutside={onCloseRequest ? (e) => e.preventDefault() : undefined}
        onEscapeKeyDown={
          onCloseRequest
            ? (e) => {
                e.preventDefault()
                onCloseRequest()
              }
            : undefined
        }
        // ao abrir, o cursor vai para o primeiro campo (se houver), e não para o botão X
        onOpenAutoFocus={(e) => {
          const content = e.currentTarget as HTMLElement
          if (!focusField) {
            e.preventDefault()
            content.focus()
            return
          }
          const field = content.querySelector<HTMLElement>(
            'input:not([disabled]):not([type="file"]):not([type="hidden"]), textarea:not([disabled])',
          )
          if (field) {
            e.preventDefault()
            field.focus()
          }
        }}
        className={cn(
          'animate-pop fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col',
          size === 'confirm' ? 'max-w-lg' : 'max-w-3xl',
          'rounded-2xl border border-border bg-surface text-ink shadow-pop focus:outline-none',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <D.Title className="text-lg font-semibold text-ink">{title}</D.Title>
            {description ? (
              <D.Description className="mt-0.5 text-sm text-subtle">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {headerExtra}
            {onCloseRequest ? (
              <button type="button" aria-label={closeLabel} className={closeClass} onClick={onCloseRequest}>
                <X className="size-5" aria-hidden />
              </button>
            ) : (
              <D.Close aria-label={closeLabel} className={closeClass}>
                <X className="size-5" aria-hidden />
              </D.Close>
            )}
          </div>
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
