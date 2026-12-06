import { Check, ChevronDown } from 'lucide-react'
import { useRef, type RefObject } from 'react'
import { Select as S } from 'radix-ui'
import { cn } from '../../lib/cn'

export interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectProps<T extends string> {
  /** Nome para leitores de tela (ex.: "Perfil de Maria Souza"). */
  label: string
  value: T
  onChange: (value: T) => void
  options: SelectOption<T>[]
  disabled?: boolean
  className?: string
  /** Para onde vai o foco depois de escolher uma opção (ex.: o campo de bipar). Sem isto, volta para a seleção. */
  focusAfterChoice?: RefObject<HTMLElement | null>
}

/**
 * Seleção (menu de escolha): mostra o valor atual e abre a lista ao clicar.
 * Usar para trocar um valor direto na linha da tabela (ex.: perfil do usuário)
 * ou quando há mais opções do que cabem no seletor lado a lado.
 * Lista longa rola dentro do menu (até 20rem, ou o espaço que sobra na tela).
 */
export function Select<T extends string>({ label, value, onChange, options, disabled, className, focusAfterChoice }: SelectProps<T>) {
  const chose = useRef(false)
  return (
    <S.Root
      value={value}
      onValueChange={(v) => {
        chose.current = true
        onChange(v as T)
      }}
      disabled={disabled}
    >
      <S.Trigger
        aria-label={label}
        className={cn(
          'inline-flex h-9 min-w-36 items-center justify-between gap-2 rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink shadow-card transition-colors',
          'hover:bg-neutral-soft focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none',
          'data-[state=open]:border-primary data-[state=open]:ring-4 data-[state=open]:ring-primary-soft',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface',
          className,
        )}
      >
        <S.Value />
        <S.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-subtle" aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={6}
          onCloseAutoFocus={(e) => {
            const target = focusAfterChoice?.current
            if (chose.current && target) {
              e.preventDefault()
              target.focus()
            }
            chose.current = false
          }}
          className="animate-pop z-50 max-h-[min(var(--radix-select-content-available-height),20rem)] min-w-[var(--radix-select-trigger-width)] rounded-xl border border-border bg-surface p-1.5 text-sm text-ink shadow-pop"
        >
          <S.Viewport>
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                className="flex h-9 cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 outline-none select-none data-[highlighted]:bg-neutral-soft data-[state=checked]:font-semibold"
              >
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator>
                  <Check className="size-4 text-primary" aria-hidden />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
