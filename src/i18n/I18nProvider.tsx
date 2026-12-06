import { useEffect, useMemo, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
import { I18nContext, LANGUAGES, type I18nValue, type Language } from './context'
import { en } from './locales/en'
import { ptBR, type Dictionary } from './locales/pt-BR'
import { zhTW } from './locales/zh-TW'

const dictionaries: Record<Language, Dictionary> = { 'pt-BR': ptBR, en, 'zh-TW': zhTW }

/** Fuso fixo da operação, para todo mundo ver o mesmo horário. */
const TIME_ZONE = 'America/Sao_Paulo'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [saved, setLang] = usePersistentState<Language>('dwops.lang', 'pt-BR')
  const lang = LANGUAGES.includes(saved) ? saved : 'pt-BR'

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo<I18nValue>(() => {
    const dateTime = new Intl.DateTimeFormat(lang, {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: TIME_ZONE,
    })
    const longDate = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: TIME_ZONE })
    const number = new Intl.NumberFormat(lang)
    return {
      lang,
      setLang,
      t: dictionaries[lang],
      formatDateTime: (d) => dateTime.format(d),
      formatDate: (d) => longDate.format(d),
      formatNumber: (n) => number.format(n),
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
