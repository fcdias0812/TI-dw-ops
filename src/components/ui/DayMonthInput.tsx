import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { Select } from './Select'

interface DayMonthInputProps {
  label: string
  day: number
  month: number
  onChange: (day: number, month: number) => void
  disabled?: boolean
  error?: string
  required?: boolean
}

/**
 * Dia e mês sem ano, para o que se repete todo ano (ex.: feriado de 21/04,
 * férias de 21/12 a 03/01): o dia e o nome do mês, lado a lado.
 */
export function DayMonthInput({ label, day, month, onChange, disabled, error, required }: DayMonthInputProps) {
  const { t, formatNumber, monthName } = useI18n()
  return (
    <fieldset className="flex min-w-0 flex-1 flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </legend>
      <div className="grid w-full max-w-72 grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
        <Select
          label={fill(t.common.dayOf, { name: label })}
          value={String(day)}
          onChange={(v) => onChange(Number(v), month)}
          options={Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: formatNumber(i + 1) }))}
          disabled={disabled}
          className="h-10 w-full min-w-0!"
        />
        <Select
          label={fill(t.common.monthOf, { name: label })}
          value={String(month)}
          onChange={(v) => onChange(day, Number(v))}
          options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: monthName(i + 1) }))}
          disabled={disabled}
          className="h-10 w-full min-w-0!"
        />
      </div>
      {error && <span className="text-xs text-danger">{error}</span>}
    </fieldset>
  )
}
