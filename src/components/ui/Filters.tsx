import { FilterX } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Button } from './Button'
import { Select } from './Select'

/** Valor de "todos" nos filtros de lista. */
export const ALL = '__all__'

interface FilterSelectProps {
  /** Nome da coluna (ex.: "Categoria"). */
  label: string
  value: string
  onChange: (value: string) => void
  /** Valores que existem na coluna (sem repetir). */
  options: { value: string; label: string }[]
}

/** Filtro de uma coluna que se repete (categoria, marca, situação…): "Todos" + os valores. */
export function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  const { t } = useI18n()
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-muted" aria-hidden>
        {label}
      </span>
      <Select
        label={label}
        value={value}
        onChange={onChange}
        options={[{ value: ALL, label: t.table.all }, ...options]}
        className={cn('w-full', value !== ALL && 'border-primary')}
      />
    </div>
  )
}

interface DateRangeFilterProps {
  label: string
  from: string
  to: string
  onChange: (from: string, to: string) => void
}

/** Filtro de período de uma coluna de data: "de" e "até" (os dois opcionais). Ocupa duas colunas, para as datas caberem inteiras. */
export function DateRangeFilter({ label, from, to, onChange }: DateRangeFilterProps) {
  const { t } = useI18n()
  const input =
    'h-9 w-full min-w-0 rounded-lg border bg-surface px-2.5 text-sm text-ink shadow-card focus:border-primary focus:ring-4 focus:ring-primary-soft focus:outline-none'
  return (
    <fieldset className="flex min-w-0 flex-col gap-1 sm:col-span-2">
      <legend className="mb-1 text-xs font-medium text-muted">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="date"
          aria-label={`${label} — ${t.table.from}`}
          title={t.table.from}
          value={from}
          max={to || undefined}
          onChange={(e) => onChange(e.target.value, to)}
          className={cn(input, from ? 'border-primary' : 'border-border-strong')}
        />
        <input
          type="date"
          aria-label={`${label} — ${t.table.to}`}
          title={t.table.to}
          value={to}
          min={from || undefined}
          onChange={(e) => onChange(from, e.target.value)}
          className={cn(input, to ? 'border-primary' : 'border-border-strong')}
        />
      </div>
    </fieldset>
  )
}

interface FilterBarProps {
  children: ReactNode
  /** Há algum filtro ligado? Mostra o "Limpar filtros". */
  active: boolean
  onClear: () => void
}

/**
 * Filtros da lista, lado a lado: quantos couberem na largura (um embaixo do outro no celular). Filtro ligado
 * fica com a borda azul; "Limpar filtros" volta tudo para "Todos".
 */
export function FilterBar({ children, active, onClear }: FilterBarProps) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">{children}</div>
      {active && (
        <div>
          <Button variant="ghost" size="sm" className="-ml-2" icon={<FilterX className="size-4" aria-hidden />} onClick={onClear}>
            {t.table.clearFilters}
          </Button>
        </div>
      )}
    </div>
  )
}
