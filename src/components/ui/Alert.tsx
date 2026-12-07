import { CircleAlert, CircleCheck, CircleX, Info, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type AlertTone = 'info' | 'success' | 'warning' | 'danger'

const tones: Record<AlertTone, { box: string; icon: LucideIcon; iconColor: string }> = {
  info: { box: 'border-info/30 bg-info-soft text-info-ink', icon: Info, iconColor: 'text-info' },
  success: { box: 'border-success/30 bg-success-soft text-success-ink', icon: CircleCheck, iconColor: 'text-success' },
  warning: { box: 'border-warning/30 bg-warning-soft text-warning-ink', icon: CircleAlert, iconColor: 'text-warning' },
  danger: { box: 'border-danger/30 bg-danger-soft text-danger-ink', icon: CircleX, iconColor: 'text-danger' },
}

interface AlertProps {
  tone: AlertTone
  children: ReactNode
  /** Ícone diferente do padrão do tom (opcional). */
  icon?: LucideIcon
  /** Botão no fim do aviso (ex.: fechar). */
  action?: ReactNode
  className?: string
}

/** Aviso destacado. A cor segue o significado e sempre vem com ícone. */
export function Alert({ tone, children, icon, action, className }: AlertProps) {
  const t = tones[tone]
  const Icon = icon ?? t.icon
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', t.box, className)}
    >
      <Icon className={cn('mt-0.5 size-4.5 shrink-0', t.iconColor)} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  )
}
