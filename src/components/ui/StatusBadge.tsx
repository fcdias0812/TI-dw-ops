import { CircleAlert, CircleCheck, CircleMinus, CircleX, Info, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

/** Tom do status: a cor segue o significado, nunca o gosto. */
export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const tones: Record<Tone, { className: string; icon: LucideIcon }> = {
  success: { className: 'bg-success-soft text-success-ink', icon: CircleCheck },
  warning: { className: 'bg-warning-soft text-warning-ink', icon: CircleAlert },
  danger: { className: 'bg-danger-soft text-danger-ink', icon: CircleX },
  info: { className: 'bg-info-soft text-info-ink', icon: Info },
  neutral: { className: 'bg-neutral-soft text-neutral-ink', icon: CircleMinus },
}

interface StatusBadgeProps {
  tone: Tone
  label: string
}

/** Todo status tem texto + ícone (não depende só da cor). */
export function StatusBadge({ tone, label }: StatusBadgeProps) {
  const { className, icon: Icon } = tones[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  )
}
