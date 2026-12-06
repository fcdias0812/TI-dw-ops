import { Lock, LockOpen } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Tooltip } from './Tooltip'

interface LockToggleProps {
  locked: boolean
  onChange: (locked: boolean) => void
  /** O que a trava protege, em texto curto (vira a dica). Ex.: "Protege o cargo dos usuários". */
  hint: string
  className?: string
}

/**
 * Trava: protege um campo da lista contra troca sem querer (ex.: cargo dos
 * usuários). Vem travada ao abrir a tela; um clique destrava, outro trava,
 * sem senha. Travada = cinza, cadeado fechado; destravada = laranja (atenção),
 * cadeado aberto.
 */
export function LockToggle({ locked, onChange, hint, className }: LockToggleProps) {
  const { t } = useI18n()
  return (
    <Tooltip content={hint}>
      <button
        type="button"
        aria-pressed={!locked}
        aria-description={hint}
        onClick={() => onChange(!locked)}
        className={cn(
          'inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold shadow-card transition-colors',
          'focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none [&_svg]:size-4',
          locked
            ? 'border-border-strong bg-surface text-muted hover:bg-canvas hover:text-ink'
            : 'border-warning bg-warning-soft text-warning-ink',
          className,
        )}
      >
        {locked ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
        {locked ? t.common.locked : t.common.unlocked}
      </button>
    </Tooltip>
  )
}
