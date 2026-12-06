import { createContext, useContext } from 'react'

export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export interface ThemeValue {
  /** O que a pessoa escolheu. */
  theme: ThemeChoice
  setTheme: (theme: ThemeChoice) => void
  /** O tema que está valendo agora (sistema já resolvido). */
  resolved: ResolvedTheme
}

export const ThemeContext = createContext<ThemeValue | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme precisa estar dentro de <ThemeProvider>')
  return value
}
