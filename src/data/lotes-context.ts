import { createContext, useContext } from 'react'
import type { DeviceField, DeviceFlag, SheetField } from '../config/devices'
import { LEGACY_ROUTE, MANDATORY_STAGES, PROCESSING_STAGES, normalizeRoute, type ProcessingStage } from '../config/processing'
import type { Answers } from './devices-context'

/** Período em que uma pessoa foi responsável pelo lote. */
export interface ResponsiblePeriod {
  userId: string
  /** Nome na hora da troca (vale se a pessoa for renomeada depois). */
  userName: string
  /** Início (ISO, data e hora). */
  from: string
  /** Fim (ISO). Sem fim = responsável atual. */
  to?: string
}

/** Uma linha da lista de dispositivos do cliente, só com o que o sistema usa. */
export type LoteSheetRow = { type: string } & Partial<Record<SheetField, string>>

/**
 * Planilha do cliente informada no lote (opcional). O arquivo não fica guardado:
 * só a lista de dispositivos já lida (tipo + informações mapeadas). Para mudar a
 * aba ou as colunas, a planilha é importada de novo.
 */
export interface LoteSpreadsheet {
  fileName: string
  fileSize: number
  importedAt: string
  /** Aba da lista de dispositivos e a linha dos títulos dela. */
  sheet: string
  headerRow: number
  /** Colunas com título da aba (letra + título), para mostrar o mapeamento. */
  sheetColumns: { key: string; title: string }[]
  /** Coluna (letra) com o tipo do dispositivo (ex.: Notebook, Monitor, Cadeira). */
  typeColumn: string
  /** Coluna (letra) de cada informação; sem coluna = a planilha não tem. */
  columns: Partial<Record<SheetField, string>>
  rows: LoteSheetRow[]
  /** Tipos escolhidos para o recebimento (como estão escritos na planilha). */
  receiveTypes: string[]
}

/** Equipamento conferido (bipado) no lote. */
export interface Equipamento {
  id: string
  /** Id da categoria (Cadastros › Dispositivos). */
  category: string
  /** Informações de texto (só as da categoria). */
  info: Partial<Record<DeviceField, string>>
  /** Perguntas de Sim ou Não (só as que apareceram): id da pergunta → resposta. */
  checks: Answers
  /** Situação em relação à lista do cliente; sem planilha no lote = sem situação. */
  flag?: DeviceFlag
  /** Tipo na planilha do cliente, quando foi achado nela. */
  sheetType?: string
  /** Quando a conferência começou (serial bipado); `createdAt` é quando foi salva. Registros antigos não têm. */
  startedAt?: string
  createdAt: string
  userId: string
  userName: string
}

export interface EquipamentoInput {
  category: string
  info: Partial<Record<DeviceField, string>>
  checks: Answers
  /** Início da conferência (só ao cadastrar; na correção fica o de antes). */
  startedAt?: string
}

/** Período em que o lote ficou numa etapa do processamento. */
export interface StagePeriod {
  stage: ProcessingStage
  /** Início (ISO). */
  from: string
  /** Fim (ISO). Sem fim = etapa atual. */
  to?: string
  /** Quem colocou o lote nesta etapa (sem = cadastro do lote). */
  byId?: string
  byName?: string
  /** Observação obrigatória quando o lote voltou para esta etapa. */
  note?: string
}

/** Lote que chegou na empresa (Operação › Lotes). */
export interface Lote {
  id: string
  /** Código digitado; não repete (sem diferença de maiúsculas, acentos e espaços nas pontas). */
  code: string
  clienteId: string
  /** Só o dia, no formato AAAA-MM-DD. */
  arrivalDate: string
  createdAt: string
  /** Do mais antigo ao atual; o último (sem `to`) é o responsável de agora. */
  responsibles: ResponsiblePeriod[]
  spreadsheet?: LoteSpreadsheet
  /** Na ordem em que foram conferidos. */
  equipamentos?: Equipamento[]
  /** Etapas, da primeira à atual. Lotes antigos não têm: começam na Conferência ao serem cadastrados. */
  stages?: StagePeriod[]
  /** Etapas por onde o lote passa, na ordem. Lotes antigos não têm: todas menos COD (ver `loteRoute`). */
  route?: ProcessingStage[]
  /** Quando o lote terminou a última etapa (Estoque). */
  finishedAt?: string
  finishedBy?: { id: string; name: string }
}

/** Data de chegada mais antiga aceita (evita ano digitado pela metade, ex.: 0202). */
export const MIN_ARRIVAL_DATE = '2000-01-01'

export interface LoteInput {
  code: string
  clienteId: string
  /** AAAA-MM-DD, de MIN_ARRIVAL_DATE até hoje. */
  arrivalDate: string
  /** Planilha do cliente (opcional); sem = lote sem planilha. */
  spreadsheet?: LoteSpreadsheet
  /** Etapas por onde o lote passa (Conferência e Estoque sempre entram). */
  route: ProcessingStage[]
}

/**
 * codeTaken = código já usado em outro lote; invalidClient = cliente não existe
 * (ou está inativo, num lote novo); invalidUser = usuário não existe ou está inativo;
 * invalidDate = data inválida ou no futuro; sameResponsible = já é o responsável.
 */
export type LoteError =
  | 'codeTaken'
  | 'notFound'
  | 'invalidClient'
  | 'invalidUser'
  | 'invalidDate'
  | 'sameResponsible'
  /** Planilha sem nenhum tipo escolhido para recebimento. */
  | 'noReceiveTypes'
  /** O navegador não tem mais espaço para guardar (ex.: lista de dispositivos grande). */
  | 'storageFull'
  /** Serial (ou IMEI) já conferido neste lote. */
  | 'duplicateDevice'
  /** Falta informação obrigatória do equipamento. */
  | 'invalidDevice'
  /** Etapa que não dá para escolher agora (ex.: avançar a última, voltar para a frente). */
  | 'invalidStage'
  /** Voltar etapa pede uma observação. */
  | 'noteRequired'
  /** Etapas que não dá para mudar: a que o lote já passou (ou deixou para trás). */
  | 'invalidRoute'

export type LoteResult<T = void> = { ok: true; value: T } | { ok: false; error: LoteError }

export interface LotesValue {
  lotes: Lote[]
  /** Cadastra o lote; o período do responsável começa agora. */
  create: (input: LoteInput & { responsibleId: string }) => LoteResult<Lote>
  /** Código, cliente e data de chegada (o responsável muda em `setResponsible`). */
  update: (id: string, input: LoteInput) => LoteResult
  /** Fecha agora o período do responsável atual e abre o do novo. */
  setResponsible: (id: string, userId: string) => LoteResult
  /** Grava um equipamento conferido; a situação sai da planilha do cliente. */
  addEquipamento: (loteId: string, input: EquipamentoInput, by: { id: string; name: string }) => LoteResult<Equipamento>
  /** Corrige um equipamento já conferido (a situação é recalculada com a lista do cliente de agora). */
  updateEquipamento: (loteId: string, equipamentoId: string, input: EquipamentoInput) => LoteResult<Equipamento>
  /** Exclui um equipamento conferido por engano (o que ele tinha fica registrado na auditoria). */
  removeEquipamento: (loteId: string, equipamentoId: string) => LoteResult
  /** Passa o lote para a próxima etapa (só o gestor, depois de avaliar o trabalho). */
  advanceStage: (loteId: string, by: { id: string; name: string }) => LoteResult
  /** Volta o lote para uma etapa anterior, com observação (reabre lote finalizado). */
  returnStage: (loteId: string, stage: ProcessingStage, note: string, by: { id: string; name: string }) => LoteResult
  /** Finaliza o lote na última etapa: o SLA global para de contar. */
  finishLote: (loteId: string, by: { id: string; name: string }) => LoteResult
}

export const LotesContext = createContext<LotesValue | null>(null)

export function useLotes() {
  const value = useContext(LotesContext)
  if (!value) throw new Error('useLotes precisa estar dentro de <LotesProvider>')
  return value
}

/** Responsável de agora (último período, ainda aberto). */
export function currentResponsible(lote: Lote): ResponsiblePeriod | undefined {
  const last = lote.responsibles[lote.responsibles.length - 1]
  return last && !last.to ? last : undefined
}

/** Etapas do lote (lote antigo, sem histórico: Conferência desde o cadastro). */
export function stagePeriods(lote: Lote): StagePeriod[] {
  return lote.stages && lote.stages.length > 0 ? lote.stages : [{ stage: 'conferencia', from: lote.createdAt }]
}

/** Etapa atual (no lote finalizado, a última em que esteve). */
export function currentStage(lote: Lote): ProcessingStage {
  const list = stagePeriods(lote)
  return list[list.length - 1].stage
}

/** Etapas por onde o lote passa, na ordem (sempre com as que ele já passou). */
export function loteRoute(lote: Lote): ProcessingStage[] {
  return normalizeRoute([...(lote.route ?? LEGACY_ROUTE), ...stagePeriods(lote).map((p) => p.stage)])
}

/**
 * Etapas que não mudam mais no lote: as obrigatórias, as que ele já passou e
 * as que ficaram para trás da etapa atual (entram ou saem só as que vêm depois).
 */
export function lockedStages(lote: Lote): Set<ProcessingStage> {
  const visited = stagePeriods(lote).map((p) => p.stage)
  const current = PROCESSING_STAGES.indexOf(currentStage(lote))
  return new Set([...MANDATORY_STAGES, ...visited, ...PROCESSING_STAGES.filter((_, i) => i <= current)])
}

/** Data AAAA-MM-DD como Date ao meio-dia UTC: o dia não muda com o fuso ao formatar. */
export function dateOnly(value: string) {
  return new Date(`${value}T12:00:00Z`)
}
