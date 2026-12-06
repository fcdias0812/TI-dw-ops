import { Check } from 'lucide-react'
import { Checkbox as C } from 'radix-ui'
import { useId, useMemo, useState, type ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { fill } from '../../lib/fill'
import { Button } from './Button'
import { SearchInput } from './SearchInput'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
}

/** Caixa de marcar com rótulo (clicar no texto também marca). */
export function Checkbox({ checked, onChange, label, description, disabled }: CheckboxProps) {
  const id = useId()
  return (
    <div className={cn('flex items-start gap-3', disabled && 'opacity-60')}>
      <C.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        disabled={disabled}
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface shadow-card transition-colors',
          'focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none',
          'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white',
          'disabled:cursor-not-allowed',
        )}
      >
        <C.Indicator>
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        </C.Indicator>
      </C.Root>
      <label htmlFor={id} className={cn('min-w-0 text-sm text-ink', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
        {label}
        {description && <span className="block text-xs text-subtle">{description}</span>}
      </label>
    </div>
  )
}

export interface CheckListItem {
  id: string
  label: string
  /** Etiqueta curta antes do rótulo (ex.: letra da coluna). */
  badge?: string
  description?: string
}

interface CheckListProps {
  /** Nome da lista para o campo de busca (ex.: "Pesquisar coluna"). */
  searchLabel: string
  items: CheckListItem[]
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
}

/**
 * Lista para marcar vários itens: busca, contador e "marcar/desmarcar todas".
 * A lista rola sozinha quando é grande; a ordem dos itens é a original.
 */
export function CheckList({ searchLabel, items, value, onChange, disabled }: CheckListProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const selected = useMemo(() => new Set(value), [value])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((i) =>
      [i.badge, i.label, i.description].some((s) => s?.toLowerCase().includes(q)),
    )
  }, [items, query])

  // mantém a ordem original dos itens ao marcar
  const set = (ids: Set<string>) => onChange(items.filter((i) => ids.has(i.id)).map((i) => i.id))

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          className="w-full sm:max-w-xs"
          label={searchLabel}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          // Enter na busca só filtra: não envia o formulário da janela
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
        />
        <span className="text-xs text-subtle sm:ml-auto" aria-live="polite">
          {fill(t.common.selectedCount, { count: String(value.length), total: String(items.length) })}
        </span>
        {!disabled && (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => set(new Set([...selected, ...visible.map((i) => i.id)]))}
            >
              {t.common.selectAll}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => set(new Set([...selected].filter((id) => !visible.some((i) => i.id === id))))}
            >
              {t.common.clearSelection}
            </Button>
          </div>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="px-1 py-4 text-center text-sm text-subtle">{t.common.noMatches}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1 md:max-h-80 md:grid-cols-2 md:overflow-y-auto">
          {visible.map((i) => (
            <li key={i.id} className="rounded-lg px-1.5 py-1.5 hover:bg-canvas">
              <Checkbox
                checked={selected.has(i.id)}
                disabled={disabled}
                onChange={(on) => {
                  const next = new Set(selected)
                  if (on) next.add(i.id)
                  else next.delete(i.id)
                  set(next)
                }}
                label={
                  <>
                    {i.badge && (
                      <span className="mr-1.5 inline-block min-w-7 rounded bg-neutral-soft px-1 text-center font-mono text-xs font-semibold text-neutral-ink">
                        {i.badge}
                      </span>
                    )}
                    {i.label}
                  </>
                }
                description={i.description}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
