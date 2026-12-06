import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
import { ThemeContext, type ResolvedTheme, type ThemeChoice } from './context'

const query = '(prefers-color-scheme: dark)'

function systemTheme(): ResolvedTheme {
  return window.matchMedia(query).matches ? 'dark' : 'light'
}

/**
 * Aplica a classe "dark" no <html>. As cores vêm dos tokens em index.css,
 * então trocar a classe troca o sistema inteiro.
 * (index.html aplica a mesma regra antes de carregar, para não piscar.)
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = usePersistentState<ThemeChoice>('dwops.theme', 'system')
  const [system, setSystem] = useState<ResolvedTheme>(systemTheme)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setSystem(media.matches ? 'dark' : 'light')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const resolved: ResolvedTheme = theme === 'system' ? system : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolved === 'dark')
    root.style.colorScheme = resolved
  }, [resolved])

  const value = useMemo(() => ({ theme, setTheme, resolved }), [theme, setTheme, resolved])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
