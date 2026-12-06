import { createContext, useContext } from 'react'
import { PROCESSING_STAGES, SLA_PAUSE_STAGE, type ProcessingStage } from '../config/processing'
import { minutesPerDay, type Calendar, type HolidayRule, type VacationRule, type WorkSchedule } from '../lib/business-time'
import type { LocalizedName } from './devices-context'

/**
 * SLA — metas de tempo de cada etapa do lote e o calendário da empresa
 * (expediente, feriados, férias coletivas). Cadastrado em Cadastros › SLA.
 * O tempo conta só dentro do expediente (lib/business-time).
 */

/** Meta em horas úteis ou em dias úteis (1 dia útil = o expediente de um dia, ex.: 7h30). */
export type SlaUnit = 'hours' | 'days'

export interface SlaTarget {
  value: number
  unit: SlaUnit
}

/** Meta global: a soma das metas das etapas (hoje) ou um valor próprio. */
export type GlobalMode = 'sum' | 'fixed'

/** Tipo do feriado, para organizar a lista. */
export const HOLIDAY_SCOPES = ['nacional', 'estadual', 'facultativo', 'empresa'] as const
export type HolidayScope = (typeof HOLIDAY_SCOPES)[number]

export interface Holiday {
  id: string
  name: LocalizedName
  scope: HolidayScope
  rule: HolidayRule
}

export interface Vacation {
  id: string
  name: LocalizedName
  rule: VacationRule
}

export interface SlaSettings {
  /** Meta de cada etapa; sem meta = ainda não definida. Aguardar Cliente não tem meta (congela o SLA global). */
  targets: Partial<Record<ProcessingStage, SlaTarget>>
  globalMode: GlobalMode
  globalFixed?: SlaTarget
  schedule: WorkSchedule
  holidays: Holiday[]
  vacations: Vacation[]
}

export interface HolidayInput {
  name: LocalizedName
  scope: HolidayScope
  rule: HolidayRule
}

export interface VacationInput {
  name: LocalizedName
  rule: VacationRule
}

/** invalid = dado incompleto ou fora do lugar (ex.: saída antes da entrada); nameTaken = nome repetido. */
export type SlaError = 'invalid' | 'notFound' | 'nameTaken'
export type SlaResult<T = void> = { ok: true; value: T } | { ok: false; error: SlaError }

export interface SlaValue extends SlaSettings {
  /** Calendário para a conta do tempo útil. */
  calendar: Calendar
  /** Minutos de trabalho num dia útil. */
  dayMinutes: number
  setTargets: (targets: SlaSettings['targets'], globalMode: GlobalMode, globalFixed?: SlaTarget) => SlaResult
  setSchedule: (schedule: WorkSchedule) => SlaResult
  createHoliday: (input: HolidayInput) => SlaResult<Holiday>
  updateHoliday: (id: string, input: HolidayInput) => SlaResult
  removeHoliday: (id: string) => SlaResult
  createVacation: (input: VacationInput) => SlaResult<Vacation>
  updateVacation: (id: string, input: VacationInput) => SlaResult
  removeVacation: (id: string) => SlaResult
}

export const SlaContext = createContext<SlaValue | null>(null)

export function useSla() {
  const value = useContext(SlaContext)
  if (!value) throw new Error('useSla precisa estar dentro de <SlaProvider>')
  return value
}

/* ---------- regras (funções puras) ---------- */

/** Etapas com meta (todas menos Aguardar Cliente). */
export const TARGET_STAGES = PROCESSING_STAGES.filter((s) => s !== SLA_PAUSE_STAGE)

/** Meta em minutos úteis. */
export const targetMinutes = (target: SlaTarget | undefined, dayMinutes: number) =>
  target ? (target.unit === 'hours' ? target.value * 60 : target.value * dayMinutes) : undefined

/**
 * Meta global em minutos: soma das metas das etapas por onde o lote passa
 * (todas precisam ter meta) ou o valor próprio. Sem meta completa = undefined.
 */
export function globalTargetMinutes(
  settings: Pick<SlaSettings, 'targets' | 'globalMode' | 'globalFixed'>,
  dayMinutes: number,
  stages: readonly ProcessingStage[] = PROCESSING_STAGES,
) {
  if (settings.globalMode === 'fixed') return targetMinutes(settings.globalFixed, dayMinutes)
  let total = 0
  for (const s of stages) {
    if (s === SLA_PAUSE_STAGE) continue
    const m = targetMinutes(settings.targets[s], dayMinutes)
    if (m === undefined) return undefined
    total += m
  }
  return total
}

export const calendarOf = (s: Pick<SlaSettings, 'schedule' | 'holidays' | 'vacations'>): Calendar => ({
  schedule: s.schedule,
  holidays: s.holidays.map((h) => h.rule),
  vacations: s.vacations.map((v) => v.rule),
})

export { minutesPerDay }
