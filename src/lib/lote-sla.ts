import { SLA_PAUSE_STAGE, type ProcessingStage } from '../config/processing'
import { loteRoute, stagePeriods, type Lote } from '../data/lotes-context'
import { globalTargetMinutes, targetMinutes, type SlaSettings } from '../data/sla-context'
import { businessMinutes, type Calendar } from './business-time'

/** O que a conta do SLA precisa (vem do useSla). */
export type SlaInput = Pick<SlaSettings, 'targets' | 'globalMode' | 'globalFixed'> & { calendar: Calendar; dayMinutes: number }

export interface StageTime {
  stage: ProcessingStage
  /** Minutos úteis somados (o lote pode ter passado mais de uma vez pela etapa). */
  minutes: number
  /** Primeiro início e último fim (sem fim = etapa atual). */
  firstFrom?: string
  lastTo?: string
  /** Meta em minutos úteis (sem = sem meta). */
  target?: number
  percent?: number
  /** Etapa em que o lote está agora. */
  current: boolean
}

export interface LoteSla {
  /** Só as etapas por onde o lote passa, na ordem. */
  stages: StageTime[]
  current: ProcessingStage
  finished: boolean
  /** Etapa atual. */
  stage: StageTime
  /** Do cadastro ao fim da última etapa, sem o tempo em Aguardar Cliente. */
  global: { minutes: number; target?: number; percent?: number; paused: boolean }
}

const percentOf = (minutes: number, target?: number) => (target && target > 0 ? (minutes / target) * 100 : undefined)

/** Tempos e SLA do lote agora (`now` em ms). */
export function loteSla(lote: Lote, sla: SlaInput, now: number): LoteSla {
  const periods = stagePeriods(lote)
  const last = periods[periods.length - 1]
  const finished = !!lote.finishedAt
  const byStage = new Map<ProcessingStage, StageTime>()
  let global = 0

  for (const p of periods) {
    const end = p.to ?? lote.finishedAt ?? new Date(now).toISOString()
    const minutes = businessMinutes(sla.calendar, p.from, end)
    if (p.stage !== SLA_PAUSE_STAGE) global += minutes
    const item = byStage.get(p.stage) ?? { stage: p.stage, minutes: 0, current: false }
    item.minutes += minutes
    item.firstFrom ??= p.from
    item.lastTo = p.to
    byStage.set(p.stage, item)
  }

  const route = loteRoute(lote)
  const stages = route.map((stage) => {
    const item = byStage.get(stage) ?? { stage, minutes: 0, current: false }
    const target = stage === SLA_PAUSE_STAGE ? undefined : targetMinutes(sla.targets[stage], sla.dayMinutes)
    return {
      ...item,
      target,
      percent: item.firstFrom ? percentOf(item.minutes, target) : undefined,
      current: !finished && stage === last.stage,
    }
  })
  const globalTarget = globalTargetMinutes(sla, sla.dayMinutes, route)

  return {
    stages,
    current: last.stage,
    finished,
    stage: stages.find((s) => s.stage === last.stage)!,
    global: {
      minutes: global,
      target: globalTarget,
      percent: percentOf(global, globalTarget),
      paused: !finished && last.stage === SLA_PAUSE_STAGE,
    },
  }
}
