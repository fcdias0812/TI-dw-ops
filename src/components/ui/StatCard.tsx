import { cn } from '../../lib/cn'
import type { Tone } from './StatusBadge'

const bar: Record<Tone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-neutral',
}

interface StatCardProps {
  label: string
  value: string | number
  tone?: Tone
  className?: string
}

/** Número de destaque (indicador). A barra lateral segue a cor do significado. */
export function StatCard({ label, value, tone = 'neutral', className }: StatCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card',
        className,
      )}
    >
      <span className={cn('absolute inset-y-0 left-0 w-1', bar[tone])} aria-hidden />
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-ink">{value}</p>
    </div>
  )
}
