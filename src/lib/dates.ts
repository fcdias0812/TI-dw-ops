/** Fuso fixo da operação, para todo mundo ver o mesmo horário e o mesmo "hoje". */
export const TIME_ZONE = 'America/Sao_Paulo'

/** Hoje no fuso da operação, no formato AAAA-MM-DD (o do campo de data). */
export function todayISO(now = new Date()) {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Confere se é uma data AAAA-MM-DD que existe (ex.: 2026-02-30 não existe). */
export function isValidISODate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}
