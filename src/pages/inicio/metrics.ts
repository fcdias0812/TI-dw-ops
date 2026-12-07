import { GRADES, PROCESSING_STAGES, SLA_PAUSE_STAGE, type Grade, type ProcessingStage } from '../../config/processing'
import { POWER_QUESTION } from '../../config/sheets'
import type { DeviceQuestion } from '../../data/devices-context'
import { currentResponsible, currentStage, type Equipamento, type Lote } from '../../data/lotes-context'
import { businessMinutes } from '../../lib/business-time'
import { todayISO } from '../../lib/dates'
import { loteSla, type LoteSla, type SlaInput } from '../../lib/lote-sla'

/**
 * Contas dos painéis do Início (funções puras: recebem os dados e devolvem os números).
 * Tempos de lote e de etapa são em minutos ÚTEIS (calendário do SLA); tempo de técnico
 * é o dos cronômetros dos equipamentos, em milissegundos corridos.
 */

/** Período AAAA-MM-DD, os dois lados inclusive ('' = sem limite). */
export interface Period {
  from: string
  to: string
}

/** % da meta a partir do qual o lote está "em risco" (mesma régua do selo do SLA). */
export const RISK_PERCENT = 80

export const dayOf = (iso: string) => todayISO(new Date(iso))
export const inPeriod = (iso: string | undefined, p: Period) => {
  if (!iso) return false
  const d = iso.length === 10 ? iso : dayOf(iso)
  return (!p.from || d >= p.from) && (!p.to || d <= p.to)
}
const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined)
const isActive = (l: Lote) => !l.finishedAt

/* ---------- Operação (agora, sem período) ---------- */

/** Lotes em andamento em cada etapa, na ordem do processamento. */
export function lotsByStage(lotes: Lote[]) {
  return PROCESSING_STAGES.map((stage) => ({ stage, lotes: lotes.filter((l) => isActive(l) && currentStage(l) === stage) }))
}

export interface SlaAlert {
  lote: Lote
  sla: LoteSla
  /** Maior % de meta usada (etapa atual ou lote todo). */
  worst: number
  late: boolean
}

/** Lotes em andamento que passaram de 80% da meta (da etapa atual ou do lote todo), do pior para o melhor. */
export function slaAlerts(lotes: Lote[], sla: SlaInput, now: number): SlaAlert[] {
  return lotes
    .filter(isActive)
    .map((lote) => {
      const s = loteSla(lote, sla, now)
      const stage = s.current === SLA_PAUSE_STAGE ? 0 : (s.stage.percent ?? 0)
      const worst = Math.max(stage, s.global.percent ?? 0)
      return { lote, sla: s, worst, late: worst > 100 }
    })
    .filter((a) => a.worst > RISK_PERCENT)
    .sort((a, b) => b.worst - a.worst)
}

/** Último movimento do lote: etapa, responsável, equipamento conferido, cronômetro, grade, foto ou documento. */
export function lastActivity(l: Lote) {
  const times: string[] = [l.createdAt, ...(l.stages ?? []).map((s) => s.from), ...l.responsibles.map((r) => r.from)]
  for (const e of l.equipamentos ?? []) {
    times.push(e.createdAt)
    if (e.gradedAt) times.push(e.gradedAt)
    for (const t of e.timers ?? []) times.push(t.to ?? t.from)
    for (const p of e.photos ?? []) times.push(p.at)
  }
  for (const d of l.documents ?? []) times.push(d.uploadedAt)
  if (l.osInstall) times.push(l.osInstall.at)
  return times.reduce((a, b) => (b > a ? b : a))
}

export interface StalledLot {
  lote: Lote
  since: string
  /** Minutos úteis sem movimento. */
  idleMinutes: number
  /** Está em Aguardar Cliente (espera do cliente, não da operação). */
  waiting: boolean
}

/** Lotes em andamento sem nenhum movimento há pelo menos um dia útil (e sem cronômetro rodando). */
export function stalledLots(lotes: Lote[], sla: SlaInput, now: number): StalledLot[] {
  const day = sla.dayMinutes > 0 ? sla.dayMinutes : 8 * 60
  return lotes
    .filter((l) => isActive(l) && !(l.equipamentos ?? []).some((e) => (e.timers ?? []).some((t) => !t.to)))
    .map((lote) => {
      const since = lastActivity(lote)
      return { lote, since, idleMinutes: businessMinutes(sla.calendar, since, now), waiting: currentStage(lote) === SLA_PAUSE_STAGE }
    })
    .filter((s) => s.idleMinutes >= day)
    .sort((a, b) => b.idleMinutes - a.idleMinutes)
}

export interface RunningWork {
  lote: Lote
  equipamento: Equipamento
  stage: ProcessingStage
  from: string
}

export interface PersonLoad {
  id: string
  name: string
  /** Lotes em andamento em que é o responsável agora. */
  lotes: Lote[]
  /** Cronômetros rodando agora. */
  running: RunningWork[]
}

/** Quem está com o quê: lotes de que cada um é responsável e cronômetros rodando agora. */
export function whoHasWhat(lotes: Lote[]): PersonLoad[] {
  const people = new Map<string, PersonLoad>()
  const person = (id: string, name: string) => {
    const found = people.get(id)
    if (found) return found
    const p: PersonLoad = { id, name, lotes: [], running: [] }
    people.set(id, p)
    return p
  }
  for (const lote of lotes.filter(isActive)) {
    const r = currentResponsible(lote)
    if (r) person(r.userId, r.userName).lotes.push(lote)
    for (const e of lote.equipamentos ?? []) {
      for (const t of e.timers ?? []) {
        if (!t.to) person(t.by.id, t.by.name).running.push({ lote, equipamento: e, stage: t.stage, from: t.from })
      }
    }
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/* ---------- Produção (período) ---------- */

export interface StageAverage {
  stage: ProcessingStage
  /** Média de minutos úteis que os lotes ficaram na etapa. */
  avgMinutes: number
  /** Quantos lotes entraram na conta. */
  count: number
  target?: number
}

/** Tempo médio de cada etapa, nos lotes que saíram dela no período. */
export function stageAverages(lotes: Lote[], sla: SlaInput, now: number, period: Period): StageAverage[] {
  const acc = new Map<ProcessingStage, { minutes: number[]; target?: number }>()
  for (const lote of lotes) {
    const s = loteSla(lote, sla, now)
    for (const st of s.stages) {
      const end = st.lastTo ?? lote.finishedAt
      if (!st.firstFrom || st.current || !end || !inPeriod(end, period)) continue
      const item = acc.get(st.stage) ?? { minutes: [], target: st.target }
      item.minutes.push(st.minutes)
      acc.set(st.stage, item)
    }
  }
  return PROCESSING_STAGES.flatMap((stage) => {
    const item = acc.get(stage)
    return item ? [{ stage, avgMinutes: average(item.minutes) ?? 0, count: item.minutes.length, target: item.target }] : []
  })
}

export interface FinishedSummary {
  rows: { lote: Lote; sla: LoteSla }[]
  avgMinutes?: number
  minMinutes?: number
  maxMinutes?: number
  /** Lotes com meta definida (entram no % do SLA). */
  withTarget: number
  onTime: number
}

/** Lotes finalizados no período: tempo total (sem Aguardar Cliente) e quantos ficaram dentro da meta. */
export function finishedSummary(lotes: Lote[], sla: SlaInput, now: number, period: Period): FinishedSummary {
  const rows = lotes.filter((l) => l.finishedAt && inPeriod(l.finishedAt, period)).map((lote) => ({ lote, sla: loteSla(lote, sla, now) }))
  const minutes = rows.map((r) => r.sla.global.minutes)
  const targeted = rows.filter((r) => r.sla.global.percent !== undefined)
  return {
    rows,
    avgMinutes: average(minutes),
    minMinutes: minutes.length ? Math.min(...minutes) : undefined,
    maxMinutes: minutes.length ? Math.max(...minutes) : undefined,
    withTarget: targeted.length,
    onTime: targeted.filter((r) => (r.sla.global.percent ?? 0) <= 100).length,
  }
}

/* ---------- Qualidade (período) ---------- */

export interface DeviceRow {
  lote: Lote
  e: Equipamento
}

export const devicesOf = (lotes: Lote[]): DeviceRow[] => lotes.flatMap((lote) => (lote.equipamentos ?? []).map((e) => ({ lote, e })))

/** Quantos equipamentos receberam cada grade no período. */
export function gradeCounts(rows: DeviceRow[], period: Period): { grade: Grade; count: number }[] {
  const graded = rows.filter((r) => r.e.grade && inPeriod(r.e.gradedAt, period))
  return GRADES.map((grade) => ({ grade, count: graded.filter((r) => r.e.grade === grade).length }))
}

/**
 * A resposta é problema? Mesma regra da observação das planilhas: Liga = Não;
 * componente (SSD, RAM) = Não; bloqueio (senha na BIOS, Autopilot…) = Sim; as outras = Não.
 */
export function isProblem(q: DeviceQuestion, answer: boolean | undefined) {
  if (answer === undefined) return false
  if (q.id === POWER_QUESTION || q.component) return answer === false
  if (q.block) return answer === true
  return answer === false
}

export interface ProblemCount {
  question: DeviceQuestion
  count: number
  /** Equipamentos que responderam a pergunta. */
  asked: number
}

/** Problemas da conferência no período (equipamentos conferidos nele), do mais comum ao menos comum. */
export function problemCounts(rows: DeviceRow[], questions: DeviceQuestion[], period: Period): ProblemCount[] {
  const checked = rows.filter((r) => inPeriod(r.e.createdAt, period))
  return questions
    .map((question) => {
      const asked = checked.filter((r) => r.e.checks[question.id] !== undefined)
      return { question, asked: asked.length, count: asked.filter((r) => isProblem(question, r.e.checks[question.id])).length }
    })
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count)
}

/* ---------- Clientes (período) ---------- */

export interface GroupRow {
  id: string
  /** Lotes que chegaram no período. */
  received: number
  /** Equipamentos conferidos desses lotes. */
  devices: number
  /** Lotes em andamento agora. */
  active: number
  /** Lotes finalizados no período. */
  finished: number
  avgMinutes?: number
  /** % dos finalizados com meta que ficaram dentro dela (sem = nenhum com meta). */
  onTimePercent?: number
}

/** Números por grupo (cliente ou categoria de cliente). Grupos sem nenhum lote não aparecem. */
export function groupRows(lotes: Lote[], groupOf: (l: Lote) => string, sla: SlaInput, now: number, period: Period): GroupRow[] {
  const groups = new Map<string, Lote[]>()
  for (const l of lotes) {
    const id = groupOf(l)
    groups.set(id, [...(groups.get(id) ?? []), l])
  }
  return [...groups.entries()]
    .map(([id, list]) => {
      const received = list.filter((l) => inPeriod(l.arrivalDate, period))
      const fin = finishedSummary(list, sla, now, period)
      return {
        id,
        received: received.length,
        devices: received.reduce((n, l) => n + (l.equipamentos?.length ?? 0), 0),
        active: list.filter(isActive).length,
        finished: fin.rows.length,
        avgMinutes: fin.avgMinutes,
        onTimePercent: fin.withTarget ? (fin.onTime / fin.withTarget) * 100 : undefined,
      }
    })
    .filter((r) => r.received + r.active + r.finished > 0)
}

/* ---------- Desempenho (período, cronômetros) ---------- */

export interface WorkItem {
  userId: string
  userName: string
  lote: Lote
  equipamentoId: string
  stage: ProcessingStage
  ms: number
}

/**
 * Trabalho de cada técnico: soma dos cronômetros parados no período, por equipamento
 * e etapa (o mesmo equipamento pode ter tido o cronômetro parado e retomado).
 */
export function workItems(lotes: Lote[], period: Period): WorkItem[] {
  const acc = new Map<string, WorkItem>()
  for (const lote of lotes) {
    for (const e of lote.equipamentos ?? []) {
      for (const t of e.timers ?? []) {
        if (!t.to || !inPeriod(t.to, period)) continue
        const key = `${t.by.id}|${lote.id}|${e.id}|${t.stage}`
        const item = acc.get(key) ?? { userId: t.by.id, userName: t.by.name, lote, equipamentoId: e.id, stage: t.stage, ms: 0 }
        item.ms += Math.max(0, new Date(t.to).getTime() - new Date(t.from).getTime())
        acc.set(key, item)
      }
    }
  }
  return [...acc.values()]
}

export interface StageWork {
  stage: ProcessingStage
  devices: number
  totalMs: number
  /** Tempo médio por equipamento. */
  avgMs: number
}

/** Por etapa: quantos equipamentos e o tempo médio por equipamento. */
export function byStage(items: WorkItem[]): StageWork[] {
  return PROCESSING_STAGES.flatMap((stage) => {
    const list = items.filter((i) => i.stage === stage)
    if (list.length === 0) return []
    const totalMs = list.reduce((n, i) => n + i.ms, 0)
    return [{ stage, devices: list.length, totalMs, avgMs: totalMs / list.length }]
  })
}

export interface LotWork {
  lote: Lote
  devices: number
  totalMs: number
}

/** Por lote: equipamentos trabalhados (sem repetir) e o tempo total. */
export function byLot(items: WorkItem[]): LotWork[] {
  const acc = new Map<string, { lote: Lote; devices: Set<string>; totalMs: number }>()
  for (const i of items) {
    const item = acc.get(i.lote.id) ?? { lote: i.lote, devices: new Set<string>(), totalMs: 0 }
    item.devices.add(i.equipamentoId)
    item.totalMs += i.ms
    acc.set(i.lote.id, item)
  }
  return [...acc.values()].map((x) => ({ lote: x.lote, devices: x.devices.size, totalMs: x.totalMs })).sort((a, b) => b.totalMs - a.totalMs)
}

export interface PersonWork {
  id: string
  name: string
  devices: number
  totalMs: number
  stages: StageWork[]
}

/** Por técnico: equipamentos (sem repetir), tempo total e as médias de cada etapa. */
export function byPerson(items: WorkItem[]): PersonWork[] {
  const ids = [...new Set(items.map((i) => i.userId))]
  return ids
    .map((id) => {
      const list = items.filter((i) => i.userId === id)
      return {
        id,
        name: list[list.length - 1].userName,
        devices: new Set(list.map((i) => `${i.lote.id}|${i.equipamentoId}`)).size,
        totalMs: list.reduce((n, i) => n + i.ms, 0),
        stages: byStage(list),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}
