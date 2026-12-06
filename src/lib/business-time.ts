import { TIME_ZONE } from './dates'

/**
 * TEMPO ÚTIL — conta só o tempo dentro do expediente da empresa: dias da
 * semana de trabalho, das horas de entrada à saída, menos as pausas (café,
 * almoço), sem feriados e sem as férias coletivas. Tudo no fuso da operação.
 */

/** Horário "HH:MM". */
export type Clock = string

export interface WorkBreak {
  from: Clock
  to: Clock
}

export interface WorkSchedule {
  /** Dias de trabalho: 0 = domingo … 6 = sábado. */
  days: number[]
  start: Clock
  end: Clock
  breaks: WorkBreak[]
}

/** Feriado: todo ano no mesmo dia; em relação à Páscoa (ex.: −2 = Paixão de Cristo); ou numa data só. */
export type HolidayRule =
  { kind: 'fixed'; month: number; day: number } | { kind: 'easter'; offset: number } | { kind: 'date'; date: string }

/** Férias coletivas: todo ano (pode virar o ano, ex.: 21/12 a 03/01) ou num período só. */
export type VacationRule =
  { kind: 'yearly'; fromMonth: number; fromDay: number; toMonth: number; toDay: number } | { kind: 'once'; from: string; to: string }

export interface Calendar {
  schedule: WorkSchedule
  holidays: HolidayRule[]
  vacations: VacationRule[]
}

export const clockMinutes = (c: Clock) => {
  const [h, m] = c.split(':').map(Number)
  return h * 60 + m
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

/** Domingo de Páscoa do ano (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function easterSunday(year: number) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return isoDay(year, month, day)
}

/** Soma dias a uma data AAAA-MM-DD. */
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Data em que o feriado cai no ano (AAAA-MM-DD), ou undefined (feriado de data única em outro ano). */
export function holidayDate(rule: HolidayRule, year: number) {
  if (rule.kind === 'fixed') return isoDay(year, rule.month, rule.day)
  if (rule.kind === 'easter') return addDays(easterSunday(year), rule.offset)
  return rule.date.startsWith(`${year}-`) ? rule.date : undefined
}

/** O dia está dentro das férias? */
export function inVacation(rule: VacationRule, day: string) {
  if (rule.kind === 'once') return day >= rule.from && day <= rule.to
  const md = day.slice(5)
  const from = `${pad(rule.fromMonth)}-${pad(rule.fromDay)}`
  const to = `${pad(rule.toMonth)}-${pad(rule.toDay)}`
  // de dezembro a janeiro: vira o ano
  return from <= to ? md >= from && md <= to : md >= from || md <= to
}

/** Trechos de trabalho do dia, em minutos desde a meia-noite (expediente menos as pausas). */
export function workIntervals(schedule: WorkSchedule): [number, number][] {
  let parts: [number, number][] = [[clockMinutes(schedule.start), clockMinutes(schedule.end)]]
  for (const b of schedule.breaks) {
    const bf = clockMinutes(b.from)
    const bt = clockMinutes(b.to)
    parts = parts.flatMap(([a, z]): [number, number][] => {
      if (bt <= a || bf >= z) return [[a, z]]
      const out: [number, number][] = []
      if (bf > a) out.push([a, bf])
      if (bt < z) out.push([bt, z])
      return out
    })
  }
  return parts.filter(([a, z]) => z > a)
}

/** Minutos de trabalho num dia útil (ex.: 8h–17h menos 1h30 de pausas = 450 = 7h30). */
export const minutesPerDay = (schedule: WorkSchedule) => workIntervals(schedule).reduce((n, [a, z]) => n + z - a, 0)

/* ---------- fuso ---------- */

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

/** Dia e minuto do dia, no fuso da operação. */
function localParts(ms: number) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) + Number(p.second) / 60 }
}

/** Diferença do fuso em relação ao UTC, em minutos, naquele instante (ex.: −180). */
function offsetAt(ms: number) {
  const { day, minute } = localParts(ms)
  const asUtc = Date.parse(`${day}T00:00:00Z`) + minute * 60_000
  return Math.round((asUtc - ms) / 60_000)
}

/** Instante (ms) de "dia, minuto do dia" no fuso da operação. */
function zonedMs(day: string, minute: number) {
  const guess = Date.parse(`${day}T00:00:00Z`) + minute * 60_000
  const first = guess - offsetAt(guess) * 60_000
  // segunda conta acerta a troca de horário, se houver
  return guess - offsetAt(first) * 60_000
}

/* ---------- conta ---------- */

/** É dia de trabalho? (dia da semana do expediente, sem feriado e fora das férias) */
export function isWorkDay(cal: Calendar, day: string) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  if (!cal.schedule.days.includes(weekday)) return false
  const year = Number(day.slice(0, 4))
  if (cal.holidays.some((h) => holidayDate(h, year) === day)) return false
  return !cal.vacations.some((v) => inVacation(v, day))
}

/** Minutos úteis entre dois instantes (ISO ou ms). */
export function businessMinutes(cal: Calendar, from: string | number, to: string | number) {
  const a = typeof from === 'number' ? from : Date.parse(from)
  const z = typeof to === 'number' ? to : Date.parse(to)
  if (!(z > a)) return 0
  const intervals = workIntervals(cal.schedule)
  if (intervals.length === 0 || cal.schedule.days.length === 0) return 0
  let total = 0
  const last = localParts(z).day
  // período muito longo: limite de segurança (~20 anos)
  for (let day = localParts(a).day, guard = 0; day <= last && guard < 7400; day = addDays(day, 1), guard++) {
    if (!isWorkDay(cal, day)) continue
    for (const [s, e] of intervals) {
      const start = Math.max(a, zonedMs(day, s))
      const end = Math.min(z, zonedMs(day, e))
      if (end > start) total += (end - start) / 60_000
    }
  }
  return total
}
