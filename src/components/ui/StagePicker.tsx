import { useId } from 'react'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { Checkbox } from './CheckList'

export interface StagePickerItem<T extends string> {
  value: T
  label: string
  /** Não dá para mudar: o motivo aparece embaixo do nome (ex.: "Obrigatória"). */
  locked?: string
}

interface StagePickerProps<T extends string> {
  /** Nome do campo (ex.: "Etapas"). */
  label: string
  /** Explicação curta embaixo do nome. */
  hint?: string
  /** Todas as etapas, na ordem do processo. */
  items: StagePickerItem<T>[]
  value: T[]
  onChange: (value: T[]) => void
  disabled?: boolean
}

/**
 * Escolha das etapas por onde algo passa (ex.: o lote). As etapas ficam sempre
 * na ordem do processo; embaixo aparece o caminho que vai ser seguido.
 */
export function StagePicker<T extends string>({ label, hint, items, value, onChange, disabled }: StagePickerProps<T>) {
  const { t, formatNumber } = useI18n()
  const hintId = useId()
  const selected = new Set(value)
  const chosen = items.filter((i) => selected.has(i.value))
  // mantém a ordem do processo ao marcar
  const set = (next: Set<T>) => onChange(items.filter((i) => next.has(i.value)).map((i) => i.value))

  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5" aria-describedby={hint ? hintId : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend>
      {hint && (
        <p id={hintId} className="-mt-1 text-xs text-subtle">
          {hint}
        </p>
      )}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3">
        <ol className="gap-x-4 sm:columns-2">
          {items.map((i, index) => (
            <li key={i.value} className="break-inside-avoid rounded-lg px-1.5 py-1.5">
              <Checkbox
                checked={selected.has(i.value)}
                disabled={disabled || !!i.locked}
                onChange={(on) => {
                  const next = new Set(selected)
                  if (on) next.add(i.value)
                  else next.delete(i.value)
                  set(next)
                }}
                label={
                  <>
                    <span className="mr-1.5 text-subtle tabular-nums">{formatNumber(index + 1)}.</span>
                    {i.label}
                  </>
                }
                description={i.locked}
              />
            </li>
          ))}
        </ol>
        <p className="border-t border-border px-1.5 pt-3 text-sm text-muted" aria-live="polite">
          {fill(t.common.stagesPath, { stages: chosen.map((i) => i.label).join(' → ') })}
        </p>
      </div>
    </fieldset>
  )
}
