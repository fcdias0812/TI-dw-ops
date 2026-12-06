import { useEffect, useState } from 'react'

/** true enquanto a media query valer (ex.: '(min-width: 1024px)'). */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}

/** Tela de computador (menu lateral fixo, pode recolher). Igual ao "lg:" do Tailwind. */
export const DESKTOP = '(min-width: 1024px)'

/** Tela a partir de tablet pequeno: cabe um submenu ao lado do menu. Igual ao "sm:" do Tailwind. */
export const WIDE = '(min-width: 640px)'
