import { createContext, useContext } from 'react'
import { useI18n } from '../../i18n/context'
import { formatDuration } from '../sla/describe'
import type { Period } from './metrics'

/** O que os painéis do Início dividem: período escolhido e como abrir um lote. */
export interface DashboardShared {
  period: Period
  setPeriod: (p: Period) => void
  /** Abre a página do lote (sem = o cargo não pode ver lotes: o código aparece sem link). */
  onOpenLote?: (id: string) => void
  /** Hora de agora (ms), a mesma para todos os painéis. */
  now: number
}

export const DashboardContext = createContext<DashboardShared | null>(null)

export function useDashboard() {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('useDashboard precisa estar dentro do Início')
  return value
}

/** Minutos úteis em texto curto (ex.: "2 h 10 min"); sem valor = "—". */
export function useDuration() {
  const { t, formatNumber } = useI18n()
  return (minutes: number | undefined) => (minutes === undefined ? '—' : formatDuration(minutes, t, { formatNumber }))
}
