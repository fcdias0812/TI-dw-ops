import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Tooltip } from './Tooltip'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
}

/**
 * Campo de texto com rótulo, dica e mensagem de erro.
 * Com type="password" ganha o botão de olho para mostrar/esconder o que foi digitado.
 */
export function Field({ label, hint, error, className, id, type, ...props }: FieldProps) {
  const { t } = useI18n()
  const autoId = useId()
  const inputId = id ?? autoId
  const helpId = `${inputId}-help`
  const isPassword = type === 'password'
  const [visible, setVisible] = useState(false)
  const toggleLabel = visible ? t.common.hidePassword : t.common.showPassword

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
        {props.required && <span className="ml-0.5 text-danger">*</span>}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? helpId : undefined}
          className={cn(
            'h-10 w-full rounded-lg border bg-surface px-3 text-sm text-ink shadow-card placeholder:text-subtle',
            'focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary-soft',
            'disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-muted',
            // o olho do próprio Edge sairia junto com o nosso
            isPassword && 'pr-11 [&::-ms-reveal]:hidden',
            error ? 'border-danger' : 'border-border-strong',
          )}
          {...props}
        />
        {isPassword && (
          <Tooltip content={toggleLabel}>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={toggleLabel}
              aria-pressed={visible}
              aria-controls={inputId}
              className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-subtle transition-colors hover:bg-neutral-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none"
            >
              {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </Tooltip>
        )}
      </div>
      {(error || hint) && (
        <p id={helpId} className={cn('text-xs', error ? 'text-danger-ink' : 'text-subtle')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
