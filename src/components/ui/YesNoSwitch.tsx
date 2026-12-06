import { Switch as S } from 'radix-ui'
import { useId } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

interface YesNoSwitchProps {
  /** A pergunta (ex.: "Liga?"). */
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

/**
 * Pergunta de Sim ou Não: a pergunta à esquerda e a chave à direita, com o
 * texto "Sim"/"Não" ao lado (não depende só da cor). Ligada = azul. Começa em Não.
 * Clicar na pergunta também troca.
 */
export function YesNoSwitch({ label, checked, onChange, disabled, className }: YesNoSwitchProps) {
  const { t } = useI18n()
  const id = useId()
  return (
    <div className={cn('flex min-h-11 items-center justify-between gap-4', disabled && 'opacity-60', className)}>
      <label htmlFor={id} className={cn('min-w-0 text-sm text-ink', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
        {label}
      </label>
      <div className="flex shrink-0 items-center gap-2">
        <span className={cn('w-8 text-right text-sm font-medium', checked ? 'text-primary' : 'text-muted')} aria-hidden>
          {checked ? t.common.yes : t.common.no}
        </span>
        <S.Root
          id={id}
          checked={checked}
          onCheckedChange={onChange}
          disabled={disabled}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-neutral transition-colors',
            'focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none',
            'data-[state=checked]:bg-primary disabled:cursor-not-allowed',
          )}
        >
          <S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-card transition-transform data-[state=checked]:translate-x-[1.375rem]" />
        </S.Root>
      </div>
    </div>
  )
}
