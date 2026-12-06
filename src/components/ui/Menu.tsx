import { Check, ChevronRight } from 'lucide-react'
import { DropdownMenu as M } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Menu suspenso padrão (abre ao clicar). Teclado e leitores de tela
 * funcionam sozinhos. Regra: ação de sair/excluir por último, em
 * vermelho (tone="danger") e depois de um <MenuSeparator />.
 */
export const Menu = M.Root
export const MenuTrigger = M.Trigger
export const MenuSub = M.Sub
export const MenuRadioGroup = M.RadioGroup

const panel =
  'animate-pop z-50 min-w-56 rounded-xl border border-border bg-surface p-1.5 text-sm text-ink shadow-pop'

export function MenuContent({ className, sideOffset = 8, align = 'end', ...props }: ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content sideOffset={sideOffset} align={align} className={cn(panel, className)} {...props} />
    </M.Portal>
  )
}

const itemBase =
  'flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50'

interface MenuItemProps extends ComponentProps<typeof M.Item> {
  icon?: ReactNode
  tone?: 'default' | 'danger'
}

export function MenuItem({ icon, tone = 'default', className, children, ...props }: MenuItemProps) {
  return (
    <M.Item
      className={cn(
        itemBase,
        tone === 'danger'
          ? 'text-danger-ink data-[highlighted]:bg-danger-soft'
          : 'data-[highlighted]:bg-neutral-soft',
        className,
      )}
      {...props}
    >
      {icon && <span className={cn('shrink-0 [&_svg]:size-4', tone === 'danger' ? 'text-danger' : 'text-subtle')}>{icon}</span>}
      {children}
    </M.Item>
  )
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof M.Label>) {
  return <M.Label className={cn('px-2.5 pt-1.5 pb-1 text-xs font-medium text-subtle', className)} {...props} />
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof M.Separator>) {
  return <M.Separator className={cn('-mx-1.5 my-1.5 h-px bg-border', className)} {...props} />
}

interface MenuSubTriggerProps extends ComponentProps<typeof M.SubTrigger> {
  icon?: ReactNode
  /** Valor atual mostrado à direita (ex.: idioma escolhido). */
  value?: ReactNode
}

export function MenuSubTrigger({ icon, value, className, children, ...props }: MenuSubTriggerProps) {
  return (
    <M.SubTrigger
      className={cn(itemBase, 'data-[highlighted]:bg-neutral-soft data-[state=open]:bg-neutral-soft', className)}
      {...props}
    >
      {icon && <span className="shrink-0 text-subtle [&_svg]:size-4">{icon}</span>}
      <span className="flex-1">{children}</span>
      {value}
      <ChevronRight className="size-4 text-subtle" aria-hidden />
    </M.SubTrigger>
  )
}

export function MenuSubContent({ className, ...props }: ComponentProps<typeof M.SubContent>) {
  return (
    <M.Portal>
      <M.SubContent sideOffset={8} alignOffset={-6} className={cn(panel, 'min-w-48', className)} {...props} />
    </M.Portal>
  )
}

interface MenuRadioItemProps extends ComponentProps<typeof M.RadioItem> {
  icon?: ReactNode
}

/** Opção de escolha única, com ✓ na escolhida. */
export function MenuRadioItem({ icon, className, children, ...props }: MenuRadioItemProps) {
  return (
    <M.RadioItem
      className={cn(itemBase, 'data-[highlighted]:bg-neutral-soft data-[state=checked]:font-semibold', className)}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      <M.ItemIndicator>
        <Check className="size-4 text-primary" aria-hidden />
      </M.ItemIndicator>
    </M.RadioItem>
  )
}

interface SegmentOption<V extends string> {
  value: V
  label: string
  icon: ReactNode
}

interface MenuSegmentedProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: SegmentOption<V>[]
  label: string
}

/**
 * Seletor de 2–3 opções lado a lado (ex.: tema Claro / Escuro / Sistema)
 * dentro do menu. Escolher não fecha o menu.
 */
export function MenuSegmented<V extends string>({ value, onChange, options, label }: MenuSegmentedProps<V>) {
  return (
    <M.RadioGroup
      value={value}
      onValueChange={(v) => onChange(v as V)}
      aria-label={label}
      className={cn('mx-1 grid gap-1 rounded-lg bg-neutral-soft p-1', options.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}
    >
      {options.map((o) => (
        <M.RadioItem
          key={o.value}
          value={o.value}
          onSelect={(e) => e.preventDefault()}
          className={cn(
            'flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted outline-none select-none',
            'data-[highlighted]:ring-2 data-[highlighted]:ring-primary',
            'data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-card',
            '[&_svg]:size-3.5',
          )}
        >
          {o.icon}
          {o.label}
        </M.RadioItem>
      ))}
    </M.RadioGroup>
  )
}
