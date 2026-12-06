import { Tabs as T } from 'radix-ui'
import type { ReactNode } from 'react'

export interface TabItem<V extends string> {
  value: V
  label: string
  icon?: ReactNode
}

interface TabsProps<V extends string> {
  value: V
  onChange: (value: V) => void
  items: TabItem<V>[]
  /** Nome da fileira de abas para leitores de tela (ex.: "Seções do lote"). */
  label: string
  /** Um <TabPanel> para cada aba. */
  children: ReactNode
}

/**
 * Abas: separam assuntos de uma mesma página (ex.: Informações e Processamento
 * do lote). A aba aberta fica em azul e sublinhada; setas do teclado trocam de
 * aba. No celular, se não couberem, a fileira rola para o lado.
 */
export function Tabs<V extends string>({ value, onChange, items, label, children }: TabsProps<V>) {
  return (
    <T.Root value={value} onValueChange={(v) => onChange(v as V)} className="flex flex-col">
      <T.List aria-label={label} className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)]">
        {items.map((item) => (
          <T.Trigger
            key={item.value}
            value={item.value}
            className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium whitespace-nowrap text-muted transition-colors hover:text-ink focus-visible:rounded-t-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset data-[state=active]:border-primary data-[state=active]:text-primary [&_svg]:size-4"
          >
            {item.icon}
            {item.label}
          </T.Trigger>
        ))}
      </T.List>
      {children}
    </T.Root>
  )
}

/** Conteúdo de uma aba (usar dentro de <Tabs>). */
export function TabPanel({ value, children }: { value: string; children: ReactNode }) {
  return (
    <T.Content value={value} className="mt-5 rounded-lg">
      {children}
    </T.Content>
  )
}
