import { BR, TW, US } from 'country-flag-icons/react/3x2'
import type { Language } from '../../i18n/context'
import { cn } from '../../lib/cn'

const flags = { 'pt-BR': BR, en: US, 'zh-TW': TW } satisfies Record<Language, unknown>

/** Bandeira do idioma (desenho, funciona em qualquer computador). */
export function Flag({ lang, className }: { lang: Language; className?: string }) {
  const Svg = flags[lang]
  return (
    <Svg
      aria-hidden
      className={cn('h-3.5 w-auto shrink-0 rounded-[3px] ring-1 ring-border', className)}
    />
  )
}
