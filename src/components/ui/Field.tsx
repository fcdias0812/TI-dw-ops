import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
}

/** Campo de texto com rótulo, dica e mensagem de erro. */
export function Field({ label, hint, error, className, id, ...props }: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const helpId = `${inputId}-help`

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
        {props.required && <span className="ml-0.5 text-danger">*</span>}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? helpId : undefined}
        className={cn(
          'h-10 rounded-lg border bg-surface px-3 text-sm text-ink shadow-card placeholder:text-subtle',
          'focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary-soft',
          error ? 'border-danger' : 'border-border-strong',
        )}
        {...props}
      />
      {(error || hint) && (
        <p id={helpId} className={cn('text-xs', error ? 'text-danger-ink' : 'text-subtle')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
