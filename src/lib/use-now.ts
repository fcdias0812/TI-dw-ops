import { useEffect, useState } from 'react'

/** Agora (ms), atualizado de tempos em tempos (ex.: a cada minuto, para o SLA andar sozinho na tela). */
export function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}
