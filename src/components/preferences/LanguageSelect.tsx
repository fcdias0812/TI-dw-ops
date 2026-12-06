import { ChevronDown } from 'lucide-react'
import { LANGUAGES, useI18n, type Language } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Flag } from '../ui/Flag'
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '../ui/Menu'

/** Seletor de idioma fora do menu do perfil: botão com bandeira que abre a lista. */
export function LanguageSelect({ className }: { className?: string }) {
  const { t, lang, setLang } = useI18n()
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${t.profile.language}: ${t.languages[lang]}`}
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-ink shadow-card transition-colors',
          'hover:bg-neutral-soft data-[state=open]:ring-4 data-[state=open]:ring-primary-soft',
          className,
        )}
      >
        <Flag lang={lang} className="h-4" />
        {t.languages[lang]}
        <ChevronDown className="size-4 text-subtle" aria-hidden />
      </MenuTrigger>
      <MenuContent className="min-w-48">
        <MenuRadioGroup value={lang} onValueChange={(v) => setLang(v as Language)}>
          {LANGUAGES.map((l) => (
            <MenuRadioItem key={l} value={l} lang={l} icon={<Flag lang={l} className="h-4" />}>
              {t.languages[l]}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
