import { RadioGroup } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface SegmentOption<V extends string> {
  value: V
  label: string
  icon?: ReactNode
  /** Opção que não se aplica (aparece apagada e não pode ser escolhida). */
  disabled?: boolean
}

interface SegmentedControlProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: SegmentOption<V>[]
  /** Nome do grupo para leitores de tela (ex.: "Tema"). */
  label: string
  /** Desativa o seletor inteiro (ex.: valor que não pode mudar). */
  disabled?: boolean
  className?: string
}

/**
 * Seletor de 2–3 opções lado a lado (ex.: Claro / Escuro / Sistema).
 * Setas do teclado trocam a opção.
 */
export function SegmentedControl<V extends string>({ value, onChange, options, label, disabled, className }: SegmentedControlProps<V>) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(v) => onChange(v as V)}
      aria-label={label}
      disabled={disabled}
      orientation="horizontal"
      className={cn(
        'inline-grid gap-1 rounded-lg border border-border bg-neutral-soft p-1',
        options.length === 2 ? 'grid-cols-2' : 'grid-cols-3',
        className,
      )}
    >
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            'flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium text-muted transition-colors',
            'hover:text-ink data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-card',
            '[&_svg]:size-3.5',
            'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:text-muted data-[disabled]:data-[state=checked]:opacity-80',
          )}
        >
          {o.icon}
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
