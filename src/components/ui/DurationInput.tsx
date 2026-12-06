import { cn } from '../../lib/cn'
import { Select, type SelectOption } from './Select'

interface DurationInputProps<U extends string> {
  /** O que é (ex.: "Limpeza"); a unidade usa `unitLabel`. */
  label: string
  value: string
  onValueChange: (value: string) => void
  unit: U
  onUnitChange: (unit: U) => void
  units: SelectOption<U>[]
  /** Nome da seleção da unidade (leitores de tela), ex.: "Unidade de Limpeza". */
  unitLabel: string
  /** Texto apagado quando vazio (ex.: "sem meta"). */
  placeholder?: string
  disabled?: boolean
  /** Mensagem de erro embaixo (o campo fica vermelho). */
  error?: string
}

/**
 * Quantidade de tempo: número (aceita vírgula) e a unidade ao lado
 * (ex.: 6 horas úteis, 2 dias úteis). Vazio = não definido.
 */
export function DurationInput<U extends string>({
  label,
  value,
  onValueChange,
  unit,
  onUnitChange,
  units,
  unitLabel,
  placeholder,
  disabled,
  error,
}: DurationInputProps<U>) {
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2">
        <input
          type="text"
          inputMode="decimal"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className={cn(
            'h-10 w-24 rounded-lg border bg-surface px-3 text-right text-sm text-ink tabular-nums shadow-card placeholder:text-subtle',
            'focus:border-primary focus:ring-4 focus:ring-primary-soft focus:outline-none',
            'disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-muted',
            error ? 'border-danger' : 'border-border-strong',
          )}
        />
        <Select<U> label={unitLabel} value={unit} onChange={onUnitChange} options={units} disabled={disabled} className="h-10 min-w-32" />
      </div>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  )
}
