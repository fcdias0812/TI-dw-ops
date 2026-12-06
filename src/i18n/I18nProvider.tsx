import { useEffect, useMemo, type ReactNode } from 'react'
import { TIME_ZONE } from '../lib/dates'
import { usePersistentState } from '../lib/use-persistent-state'
import { I18nContext, LANGUAGES, type I18nValue, type Language } from './context'
import { en } from './locales/en'
import { ptBR, type Dictionary } from './locales/pt-BR'
import { zhTW } from './locales/zh-TW'

const dictionaries: Record<Language, Dictionary> = { 'pt-BR': ptBR, en, 'zh-TW': zhTW }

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
    // datas sem fuso (só dia e mês): em UTC, para o dia não mudar
    const dayMonth = new Intl.DateTimeFormat(lang, { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
    const month = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' })
    const weekday = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' })
    return {
      lang,
      setLang,
      t: dictionaries[lang],
      formatDateTime: (d) => dateTime.format(d),
      formatDate: (d) => longDate.format(d),
      formatNumber: (n) => number.format(n),
      formatDayMonth: (m, d) => dayMonth.format(Date.UTC(2024, m - 1, d)),
      monthName: (m) => month.format(Date.UTC(2024, m - 1, 1)),
      // 07/01/2024 foi um domingo
      weekdayName: (d) => weekday.format(Date.UTC(2024, 0, 7 + d)),
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
