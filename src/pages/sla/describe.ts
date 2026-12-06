import { dateOnly } from '../../data/lotes-context'
import type { I18nValue } from '../../i18n/context'
import type { Dictionary } from '../../i18n/locales/pt-BR'
import type { HolidayRule, VacationRule } from '../../lib/business-time'
import { fill } from '../../lib/fill'

type Fmt = Pick<I18nValue, 'formatNumber' | 'formatDate' | 'formatDayMonth'>

/** Tempo útil em horas e minutos (ex.: 7 h 30 min). */
export function formatDuration(minutes: number, t: Dictionary, fmt: Pick<I18nValue, 'formatNumber'>) {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return fill(t.sla.durMinutes, { m: fmt.formatNumber(m) })
  if (m === 0) return fill(t.sla.durHours, { h: fmt.formatNumber(h) })
  return fill(t.sla.durHoursMinutes, { h: fmt.formatNumber(h), m: fmt.formatNumber(m) })
}

/** Quando o feriado cai, em poucas palavras (ex.: "Todo ano em 21/04", "2 dias antes da Páscoa"). */
export function describeHoliday(rule: HolidayRule, t: Dictionary, fmt: Fmt) {
  const s = t.sla
  if (rule.kind === 'fixed') return fill(s.ruleFixed, { date: fmt.formatDayMonth(rule.month, rule.day) })
  if (rule.kind === 'date') return fill(s.ruleDate, { date: fmt.formatDate(dateOnly(rule.date)) })
  if (rule.offset === 0) return s.ruleEaster
  const n = fmt.formatNumber(Math.abs(rule.offset))
  if (Math.abs(rule.offset) === 1) return rule.offset < 0 ? s.ruleEasterBeforeOne : s.ruleEasterAfterOne
  return fill(rule.offset < 0 ? s.ruleEasterBefore : s.ruleEasterAfter, { n })
}

/** Período das férias (ex.: "Todo ano, de 21/12 a 03/01"). */
export function describeVacation(rule: VacationRule, t: Dictionary, fmt: Fmt) {
  if (rule.kind === 'yearly') {
    return fill(t.sla.vacationYearly, {
      from: fmt.formatDayMonth(rule.fromMonth, rule.fromDay),
      to: fmt.formatDayMonth(rule.toMonth, rule.toDay),
    })
  }
  return fill(t.sla.vacationOnce, { from: fmt.formatDate(dateOnly(rule.from)), to: fmt.formatDate(dateOnly(rule.to)) })
}
