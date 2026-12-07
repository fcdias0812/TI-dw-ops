import { CloudOff, ShieldX, Users, X } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { cn } from '../../lib/cn'
import { Alert } from './Alert'

export type ConnectionNoticeKind = 'offline' | 'conflict' | 'denied'

interface ConnectionNoticeProps {
  kind: ConnectionNoticeKind
  /** Sem conexão: quantas alterações esperam envio. */
  pending?: number
  /** Fechar (conflito e recusa). Sem conexão não fecha: some sozinho quando ela volta. */
  onDismiss?: () => void
  className?: string
}

const config = {
  offline: { tone: 'warning', icon: CloudOff },
  conflict: { tone: 'warning', icon: Users },
  denied: { tone: 'danger', icon: ShieldX },
} as const

/**
 * Aviso da conexão com o servidor, no rodapé da área da tela (fica à vista ao rolar).
 * Laranja = sem conexão ou versão de outra pessoa; vermelho = alteração recusada.
 */
export function ConnectionNotice({ kind, pending = 0, onDismiss, className }: ConnectionNoticeProps) {
  const { t } = useI18n()
  const c = t.connection
  const { tone, icon } = config[kind]
  return (
    <Alert
      tone={tone}
      icon={icon}
      className={cn('shadow-pop', className)}
      action={
        onDismiss && (
          <button
            type="button"
            aria-label={c.dismiss}
            className="-my-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-lg text-current hover:bg-surface/60"
            onClick={onDismiss}
          >
            <X className="size-4.5" aria-hidden />
          </button>
        )
      }
    >
      <p>{c[kind]}</p>
      {kind === 'offline' && pending > 0 && <p className="mt-1 font-semibold">{fill(c.pending, { count: String(pending) })}</p>}
    </Alert>
  )
}
