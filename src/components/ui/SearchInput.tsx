import { Search } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
}

/** Campo de pesquisa padrão das listas. */
export function SearchInput({ label: labelProp, className, placeholder, ...props }: SearchInputProps) {
  const { t } = useI18n()
  const label = labelProp ?? t.table.search
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 text-subtle shadow-card',
        'focus-within:border-primary focus-within:ring-4 focus-within:ring-primary-soft',
        className,
      )}
    >
      <Search className="size-4 shrink-0" aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
        {...props}
      />
    </div>
  )
}
