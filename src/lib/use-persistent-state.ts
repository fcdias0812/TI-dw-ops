import { useEffect, useState } from 'react'

/** Estado que sobrevive ao recarregar a página (guardado no navegador). */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved === null ? initial : (JSON.parse(saved) as T)
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* navegador sem armazenamento: segue só na memória */
    }
  }, [key, value])

  return [value, setValue] as const
}
