import { useMemo, type ReactNode } from 'react'
import { PROCESSING_STAGES } from '../config/processing'
import { clockMinutes, isoDay, type HolidayRule, type VacationRule, type WorkSchedule } from '../lib/business-time'
import { isValidISODate } from '../lib/dates'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import type { LocalizedName } from './devices-context'
import {
  SlaContext,
  TARGET_STAGES,
  calendarOf,
  minutesPerDay,
  type Holiday,
  type SlaSettings,
  type SlaTarget,
  type SlaValue,
  type Vacation,
} from './sla-context'
import { SEED_SLA } from './seed-sla'

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()

/** Nome sem espaços nas pontas; idioma vazio sai (aparece o português). */
function cleanName(name: LocalizedName): LocalizedName {
  const out: LocalizedName = { 'pt-BR': name['pt-BR'].trim() }
  if (name.en?.trim()) out.en = name.en.trim()
  if (name['zh-TW']?.trim()) out['zh-TW'] = name['zh-TW'].trim()
  return out
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const validTarget = (t: SlaTarget | undefined) => !t || (Number.isFinite(t.value) && t.value > 0 && t.value <= 100_000)
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

/** Dia que existe num ano bissexto (29/02 vale para os anos que têm). */
const validMonthDay = (month: number, day: number) => isValidISODate(isoDay(2024, month, day))

function validSchedule(s: WorkSchedule) {
  if (s.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return false
  if (![s.start, s.end, ...s.breaks.flatMap((b) => [b.from, b.to])].every((c) => CLOCK.test(c))) return false
  if (clockMinutes(s.end) <= clockMinutes(s.start)) return false
  return s.breaks.every((b) => clockMinutes(b.to) > clockMinutes(b.from))
}

function validHolidayRule(r: HolidayRule) {
  if (r.kind === 'fixed') return validMonthDay(r.month, r.day)
  if (r.kind === 'easter') return Number.isInteger(r.offset) && Math.abs(r.offset) <= 120
  return isValidISODate(r.date)
}

function validVacationRule(r: VacationRule) {
  if (r.kind === 'yearly') return validMonthDay(r.fromMonth, r.fromDay) && validMonthDay(r.toMonth, r.toDay)
  return isValidISODate(r.from) && isValidISODate(r.to) && r.to >= r.from
}

const names = (v: LocalizedName): AuditValue => ({ t: 'names', v })
const clockRange = (a: string, b: string) => `${a}–${b}`

/**
 * PROTÓTIPO: metas e calendário guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda. Toda mudança vai para a auditoria.
 */
export function SlaProvider({ children }: { children: ReactNode }) {
  const { record } = useAudit()
  const [settings, setSettings] = usePersistentState<SlaSettings>('dwops.sla', SEED_SLA)

  const value = useMemo<SlaValue>(() => {
    const { holidays, vacations } = settings
    const where = 'sla' as const
    const holidayTaken = (pt: string, exceptId?: string) => holidays.some((h) => h.id !== exceptId && plain(h.name['pt-BR']) === plain(pt))
    const vacationTaken = (pt: string, exceptId?: string) =>
      vacations.some((v) => v.id !== exceptId && plain(v.name['pt-BR']) === plain(pt))

    return {
      ...settings,
      calendar: calendarOf(settings),
      dayMinutes: minutesPerDay(settings.schedule),

      setTargets(targets, globalMode, globalFixed) {
        const clean: SlaSettings['targets'] = {}
        for (const s of TARGET_STAGES) if (targets[s]) clean[s] = targets[s]
        if (!Object.values(clean).every(validTarget)) return { ok: false, error: 'invalid' }
        if (globalMode === 'fixed' && (!globalFixed || !validTarget(globalFixed))) return { ok: false, error: 'invalid' }
        const fixed = globalMode === 'fixed' ? globalFixed : undefined
        const changes: AuditChange[] = []
        for (const s of PROCESSING_STAGES) {
          const before = settings.targets[s]
          const after = clean[s]
          if (!sameJson(before, after))
            changes.push({ field: `sla:${s}`, before: { t: 'target', v: before }, after: { t: 'target', v: after } })
        }
        if (settings.globalMode !== globalMode || !sameJson(settings.globalFixed, fixed)) {
          changes.push({
            field: 'globalTarget',
            before: { t: 'globalTarget', mode: settings.globalMode, fixed: settings.globalFixed },
            after: { t: 'globalTarget', mode: globalMode, fixed },
          })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setSettings((prev) => ({ ...prev, targets: clean, globalMode, globalFixed: fixed }))
        record({ where, action: 'slaTargets', changes })
        return { ok: true, value: undefined }
      },

      setSchedule(schedule) {
        const next: WorkSchedule = {
          days: [...new Set(schedule.days)].sort(),
          start: schedule.start,
          end: schedule.end,
          breaks: [...schedule.breaks].sort((a, b) => a.from.localeCompare(b.from)),
        }
        if (!validSchedule(next)) return { ok: false, error: 'invalid' }
        const before = settings.schedule
        const changes: AuditChange[] = []
        if (!sameJson(before.days, next.days)) {
          changes.push({ field: 'workDays', before: { t: 'weekdays', v: before.days }, after: { t: 'weekdays', v: next.days } })
        }
        if (before.start !== next.start || before.end !== next.end) {
          changes.push({
            field: 'workHours',
            before: { t: 'text', v: clockRange(before.start, before.end) },
            after: { t: 'text', v: clockRange(next.start, next.end) },
          })
        }
        if (!sameJson(before.breaks, next.breaks)) {
          const list = (s: WorkSchedule): AuditValue => ({ t: 'list', v: s.breaks.map((b) => clockRange(b.from, b.to)) })
          changes.push({ field: 'breaks', before: list(before), after: list(next) })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setSettings((prev) => ({ ...prev, schedule: next }))
        record({ where, action: 'slaSchedule', changes })
        return { ok: true, value: undefined }
      },

      createHoliday(input) {
        if (!input.name['pt-BR'].trim() || !validHolidayRule(input.rule)) return { ok: false, error: 'invalid' }
        if (holidayTaken(input.name['pt-BR'])) return { ok: false, error: 'nameTaken' }
        const holiday: Holiday = { id: crypto.randomUUID(), name: cleanName(input.name), scope: input.scope, rule: input.rule }
        setSettings((prev) => ({ ...prev, holidays: [...prev.holidays, holiday] }))
        record({
          where,
          action: 'holidayCreate',
          target: holiday.name['pt-BR'],
          changes: [
            { field: 'name', after: names(holiday.name) },
            { field: 'holidayScope', after: { t: 'holidayScope', v: holiday.scope } },
            { field: 'when', after: { t: 'holidayRule', v: holiday.rule } },
          ],
        })
        return { ok: true, value: holiday }
      },

      updateHoliday(id, input) {
        const current = holidays.find((h) => h.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        if (!input.name['pt-BR'].trim() || !validHolidayRule(input.rule)) return { ok: false, error: 'invalid' }
        if (holidayTaken(input.name['pt-BR'], id)) return { ok: false, error: 'nameTaken' }
        const next: Holiday = { id, name: cleanName(input.name), scope: input.scope, rule: input.rule }
        const changes: AuditChange[] = []
        if (!sameJson(current.name, next.name)) changes.push({ field: 'name', before: names(current.name), after: names(next.name) })
        if (current.scope !== next.scope) {
          changes.push({
            field: 'holidayScope',
            before: { t: 'holidayScope', v: current.scope },
            after: { t: 'holidayScope', v: next.scope },
          })
        }
        if (!sameJson(current.rule, next.rule)) {
          changes.push({ field: 'when', before: { t: 'holidayRule', v: current.rule }, after: { t: 'holidayRule', v: next.rule } })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setSettings((prev) => ({ ...prev, holidays: prev.holidays.map((h) => (h.id === id ? next : h)) }))
        record({ where, action: 'holidayUpdate', target: current.name['pt-BR'], changes })
        return { ok: true, value: undefined }
      },

      removeHoliday(id) {
        const current = holidays.find((h) => h.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        setSettings((prev) => ({ ...prev, holidays: prev.holidays.filter((h) => h.id !== id) }))
        record({
          where,
          action: 'holidayDelete',
          target: current.name['pt-BR'],
          changes: [
            { field: 'name', before: names(current.name) },
            { field: 'when', before: { t: 'holidayRule', v: current.rule } },
          ],
        })
        return { ok: true, value: undefined }
      },

      createVacation(input) {
        if (!input.name['pt-BR'].trim() || !validVacationRule(input.rule)) return { ok: false, error: 'invalid' }
        if (vacationTaken(input.name['pt-BR'])) return { ok: false, error: 'nameTaken' }
        const vacation: Vacation = { id: crypto.randomUUID(), name: cleanName(input.name), rule: input.rule }
        setSettings((prev) => ({ ...prev, vacations: [...prev.vacations, vacation] }))
        record({
          where,
          action: 'vacationCreate',
          target: vacation.name['pt-BR'],
          changes: [
            { field: 'name', after: names(vacation.name) },
            { field: 'when', after: { t: 'vacationRule', v: vacation.rule } },
          ],
        })
        return { ok: true, value: vacation }
      },

      updateVacation(id, input) {
        const current = vacations.find((v) => v.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        if (!input.name['pt-BR'].trim() || !validVacationRule(input.rule)) return { ok: false, error: 'invalid' }
        if (vacationTaken(input.name['pt-BR'], id)) return { ok: false, error: 'nameTaken' }
        const next: Vacation = { id, name: cleanName(input.name), rule: input.rule }
        const changes: AuditChange[] = []
        if (!sameJson(current.name, next.name)) changes.push({ field: 'name', before: names(current.name), after: names(next.name) })
        if (!sameJson(current.rule, next.rule)) {
          changes.push({ field: 'when', before: { t: 'vacationRule', v: current.rule }, after: { t: 'vacationRule', v: next.rule } })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setSettings((prev) => ({ ...prev, vacations: prev.vacations.map((v) => (v.id === id ? next : v)) }))
        record({ where, action: 'vacationUpdate', target: current.name['pt-BR'], changes })
        return { ok: true, value: undefined }
      },

      removeVacation(id) {
        const current = vacations.find((v) => v.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        setSettings((prev) => ({ ...prev, vacations: prev.vacations.filter((v) => v.id !== id) }))
        record({
          where,
          action: 'vacationDelete',
          target: current.name['pt-BR'],
          changes: [
            { field: 'name', before: names(current.name) },
            { field: 'when', before: { t: 'vacationRule', v: current.rule } },
          ],
        })
        return { ok: true, value: undefined }
      },
    }
  }, [settings, setSettings, record])

  return <SlaContext.Provider value={value}>{children}</SlaContext.Provider>
}
