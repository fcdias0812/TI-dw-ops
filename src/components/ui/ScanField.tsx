import { ScanBarcode } from 'lucide-react'
import { useId, useRef, type FormEvent, type RefObject } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './Button'
import { Select, type SelectOption } from './Select'

interface ScanFieldProps<C extends string> {
  /** Escolha que vem antes do código (ex.: categoria do equipamento). Sem = só o campo. */
  kindLabel?: string
  kind?: C
  onKindChange?: (kind: C) => void
  kindOptions?: SelectOption<C>[]
  /** Rótulo do campo (ex.: "Serial ou IMEI"). */
  label: string
  value: string
  onValueChange: (value: string) => void
  /** Sem botão = só Enter (ex.: "Próximo" na janela de gradear). */
  buttonLabel?: string
  onSubmit: () => void
  placeholder?: string
  /** Mensagem embaixo do campo (ex.: serial já conferido). */
  error?: string
  inputRef?: RefObject<HTMLInputElement | null>
}

/**
 * Campo de bipar: escolhe o tipo e digita ou bipa o código. O leitor de código
 * de barras "digita" e aperta Enter sozinho, então Enter já busca. Escolher o
 * tipo leva o foco ao campo, pronto para bipar. No celular fica um embaixo do outro.
 * Sem tipo (`kindOptions`), é só o campo (ex.: gradear, onde o equipamento já existe).
 */
export function ScanField<C extends string>({
  kindLabel,
  kind,
  onKindChange,
  kindOptions,
  label,
  value,
  onValueChange,
  buttonLabel,
  onSubmit,
  error,
  inputRef,
  placeholder,
}: ScanFieldProps<C>) {
  const withKind = !!kindOptions && kind !== undefined && !!onKindChange
  const id = useId()
  const localRef = useRef<HTMLInputElement>(null)
  const ref = inputRef ?? localRef
  const helpId = `${id}-help`

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1.5">
      <div
        className={cn(
          'grid grid-cols-1 items-end gap-3',
          withKind ? 'sm:grid-cols-[minmax(10rem,14rem)_1fr_auto]' : buttonLabel ? 'sm:grid-cols-[1fr_auto]' : '',
        )}
      >
        {withKind && (
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-sm font-medium text-ink" aria-hidden>
              {kindLabel}
            </span>
            <Select
              label={kindLabel ?? label}
              value={kind}
              onChange={onKindChange}
              options={kindOptions}
              className="h-10 w-full"
              focusAfterChoice={ref}
            />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium text-ink">
            {label}
          </label>
          <div
            className={cn(
              'flex h-10 items-center gap-2 rounded-lg border bg-surface px-3 text-subtle shadow-card',
              'focus-within:border-primary focus-within:ring-4 focus-within:ring-primary-soft',
              error ? 'border-danger' : 'border-border-strong',
            )}
          >
            <ScanBarcode className="size-4 shrink-0" aria-hidden />
            <input
              ref={ref}
              id={id}
              value={value}
              onChange={(e) => onValueChange(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder={placeholder}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? helpId : undefined}
              className="h-full min-w-0 flex-1 bg-transparent font-mono text-sm text-ink outline-none placeholder:text-subtle"
            />
          </div>
        </div>
        {buttonLabel && <Button type="submit">{buttonLabel}</Button>}
      </div>
      {error && (
        <p id={helpId} role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      )}
    </form>
  )
}
