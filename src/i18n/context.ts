import { createContext, useContext } from 'react'
import type { Dictionary } from './locales/pt-BR'

export type Language = 'pt-BR' | 'en' | 'zh-TW'

export const LANGUAGES: Language[] = ['pt-BR', 'en', 'zh-TW']

export interface I18nValue {
  /** Idioma atual. */
  lang: Language
  setLang: (lang: Language) => void
  /** Textos do idioma atual: t.nav.collapse, t.pages.inicio.title... */
  t: Dictionary
  /** Data e hora no formato do idioma atual. */
  formatDateTime: (date: Date) => string
  /** Data por extenso no formato do idioma atual (ex.: 6 de dezembro de 2026). */
  formatDate: (date: Date) => string
  /** Número no formato do idioma atual. */
  formatNumber: (n: number) => string
}

export const I18nContext = createContext<I18nValue | null>(null)

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n precisa estar dentro de <I18nProvider>')
  return value
}
