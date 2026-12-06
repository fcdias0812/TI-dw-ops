const pad = (n: number) => String(n).padStart(2, '0')

/** Tempo de cronômetro em mm:ss; a partir de 1 hora, h:mm:ss. */
export function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}
