import { createContext, useContext } from 'react'
import { DEVICE_FIELDS, type DeviceField } from '../config/devices'
import type { Language } from '../i18n/context'

/**
 * DISPOSITIVOS — o que se recebe e o que se pede na conferência.
 * Cadastrado em Cadastros › Dispositivos: categorias (Notebook, Monitor…),
 * as informações de texto de cada uma e as perguntas de Sim ou Não.
 * Pergunta marcada como bloqueio (BIOS, iCloud, Autopilot) aparece na
 * coluna Bloqueios da lista de equipamentos quando a resposta é Sim.
 * Pergunta marcada como componente (SSD, RAM) fica na parte Componentes da
 * conferência, começa em Sim e, com Não, aparece como "Sem …" na coluna
 * Componentes.
 */

/** Nome digitado nos 3 idiomas: português obrigatório; vazio nos outros = aparece o português. */
export type LocalizedName = { 'pt-BR': string; en?: string; 'zh-TW'?: string }

export const nameIn = (name: LocalizedName | undefined, lang: Language) => name?.[lang]?.trim() || name?.['pt-BR'] || ''

export interface DeviceQuestion {
  id: string
  text: LocalizedName
  /** Só aparece quando a outra pergunta (da mesma categoria) tem esta resposta. */
  dependsOn?: { questionId: string; when: boolean }
  /** Nome curto do bloqueio (ex.: "BIOS"). Presente = resposta Sim é um bloqueio. */
  block?: LocalizedName
  /** Nome do componente (ex.: "SSD"). Presente = pergunta da parte Componentes; resposta Não = "Sem SSD". */
  component?: LocalizedName
}

export interface DeviceType {
  id: string
  name: LocalizedName
  /** Informações de texto pedidas (o serial sempre). */
  fields: DeviceField[]
  /** Perguntas de Sim ou Não (aparecem na ordem da lista de perguntas). */
  questions: string[]
  /** Inativa = não aparece para bipar; os equipamentos já conferidos continuam. */
  active: boolean
}

/** Respostas de Sim ou Não do equipamento (id da pergunta → resposta). */
export type Answers = Partial<Record<string, boolean>>

export interface DeviceTypeInput {
  name: LocalizedName
  fields: DeviceField[]
  questions: string[]
}

export interface DeviceQuestionInput {
  text: LocalizedName
  dependsOn?: { questionId: string; when: boolean }
  block?: LocalizedName
  component?: LocalizedName
}

/**
 * nameTaken = nome repetido; inUse = há equipamentos (ou outra pergunta)
 * usando; cycle = uma pergunta dependeria dela mesma.
 */
export type DevicesError = 'nameTaken' | 'notFound' | 'inUse' | 'cycle' | 'invalid'

export type DevicesResult<T = void> = { ok: true; value: T } | { ok: false; error: DevicesError }

export interface DevicesValue {
  types: DeviceType[]
  questions: DeviceQuestion[]
  typeName: (id: string) => string
  questionText: (id: string) => string
  createType: (input: DeviceTypeInput) => DevicesResult<DeviceType>
  updateType: (id: string, input: DeviceTypeInput) => DevicesResult
  setTypeActive: (id: string, active: boolean) => DevicesResult
  removeType: (id: string) => DevicesResult
  createQuestion: (input: DeviceQuestionInput) => DevicesResult<DeviceQuestion>
  updateQuestion: (id: string, input: DeviceQuestionInput) => DevicesResult
  /** Sobe (-1) ou desce (+1) a pergunta na lista (é a ordem em que aparecem na conferência). */
  moveQuestion: (id: string, step: -1 | 1) => DevicesResult
  removeQuestion: (id: string) => DevicesResult
  /** Categoria com equipamentos conferidos não pode ser excluída (só desativada). */
  typeInUse: (id: string) => boolean
  /** Pergunta já respondida em algum equipamento, ou da qual outra depende, não pode ser excluída. */
  questionInUse: (id: string) => boolean
}

export const DevicesContext = createContext<DevicesValue | null>(null)

export function useDevices() {
  const value = useContext(DevicesContext)
  if (!value) throw new Error('useDevices precisa estar dentro de <DevicesProvider>')
  return value
}

/* ---------- regras (funções puras, usadas pela tela e pela camada de dados) ---------- */

/** Informações na ordem fixa, sempre com o serial. */
export const normalizeFields = (fields: DeviceField[]) => DEVICE_FIELDS.filter((f) => f === 'serial' || fields.includes(f))

/** Perguntas da categoria, na ordem da lista de perguntas. */
export function typeQuestions(types: DeviceType[], questions: DeviceQuestion[], typeId: string) {
  const ids = types.find((t) => t.id === typeId)?.questions ?? []
  return questions.filter((q) => ids.includes(q.id))
}

/**
 * Perguntas que aparecem agora, conforme as respostas (ex.: Modo AHCI só sem
 * senha na BIOS; sem resposta = Não). Se a pergunta de que ela depende não
 * aparece, ela também não; se não é desta categoria, a condição é ignorada.
 */
export function visibleQuestions(types: DeviceType[], questions: DeviceQuestion[], typeId: string, answers: Answers) {
  const list = typeQuestions(types, questions, typeId)
  const inType = new Set(list.map((q) => q.id))
  const shown = new Set<string>()
  // na ordem: quem depende vem depois; repete até estabilizar para qualquer ordem
  let changed = true
  while (changed) {
    changed = false
    for (const q of list) {
      if (shown.has(q.id)) continue
      const dep = q.dependsOn
      const ok = !dep || !inType.has(dep.questionId) || (shown.has(dep.questionId) && (answers[dep.questionId] === true) === dep.when)
      if (ok) {
        shown.add(q.id)
        changed = true
      }
    }
  }
  return list.filter((q) => shown.has(q.id))
}

/** A categoria pede IMEI (o campo de bipar aceita serial ou IMEI). */
export const usesImei = (types: DeviceType[], typeId: string) => !!types.find((t) => t.id === typeId)?.fields.includes('imei')

/** Bloqueios do equipamento: perguntas marcadas como bloqueio respondidas com Sim. */
export const blocksOf = (questions: DeviceQuestion[], answers: Answers) => questions.filter((q) => q.block && answers[q.id] === true)

/** Componentes que faltam no equipamento: perguntas de componente respondidas com Não (sem resposta = tem). */
export const missingComponentsOf = (questions: DeviceQuestion[], answers: Answers) =>
  questions.filter((q) => q.component && answers[q.id] === false)

/** A pergunta `id` passaria a depender dela mesma com essa condição? */
export function makesCycle(questions: DeviceQuestion[], id: string, dependsOn: string | undefined) {
  let current = dependsOn
  const seen = new Set<string>()
  while (current) {
    if (current === id || seen.has(current)) return true
    seen.add(current)
    current = questions.find((q) => q.id === current)?.dependsOn?.questionId
  }
  return false
}
