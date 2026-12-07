import { createContext, useContext } from 'react'
import type { DeviceField, DeviceFlag, SheetField } from '../config/devices'
import {
  DOCS_PER_DEVICE,
  LEGACY_ROUTE,
  MANDATORY_STAGES,
  PROCESSING_STAGES,
  normalizeRoute,
  PHOTO_SLOTS,
  PHOTO_STAGE,
  skipsStage,
  type PhotoSlot,
  validationRequired,
  type Grade,
  type ProcessingStage,
} from '../config/processing'
import { SSD_QUESTION } from '../config/devices'
import type { DocFormat, DocRead, SanitizationTool } from '../lib/sanitization-docs'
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
  /** Grade dada na etapa Testes + Grade, quando e por quem. */
  grade?: Grade
  gradedAt?: string
  gradedBy?: { id: string; name: string }
  /** Cronômetros das etapas (sanitização, SO, testes, limpeza, fotos), na ordem em que começaram. */
  timers?: DeviceTimer[]
  /** Fotos da etapa Fotos (uma por espaço, 1 a 3). O arquivo fica no navegador (document-store). */
  photos?: DevicePhoto[]
}

/** Foto do equipamento: em qual espaço, o arquivo e quem tirou. */
export interface DevicePhoto {
  slot: PhotoSlot
  fileId: string
  /** Tipo do arquivo (ex.: image/jpeg) e tamanho em bytes. */
  type: string
  size: number
  at: string
  by: { id: string; name: string }
}

/** Um período cronometrado do equipamento numa etapa (bipou para começar e para parar). */
export interface DeviceTimer {
  stage: ProcessingStage
  /** Início (ISO). */
  from: string
  /** Fim (ISO). Sem fim = rodando. */
  to?: string
  /** Quem começou (o técnico que está fazendo o equipamento). */
  by: { id: string; name: string }
  /** Quem parou (quando foi outra pessoa). */
  stoppedBy?: { id: string; name: string }
}

/**
 * Instalação do sistema operacional do lote todo: deu certo ou não. Não se registra mais
 * (fica só para lotes antigos que já tinham o registro).
 */
export interface OsInstall {
  ok: boolean
  note?: string
  at: string
  by: { id: string; name: string }
}

/** Documento de sanitização (2 por equipamento) ou de validação (5% dos equipamentos). */
export type DocKind = 'sanitization' | 'validation'

/**
 * Por que o documento ficou "para conferir" (sem equipamento): o serial não é
 * de nenhum equipamento do lote, o equipamento já tinha os 2, o serial não foi
 * achado, achou mais de um, o equipamento foi excluído ou não tem SSD.
 */
export type DocPending = 'notInLot' | 'full' | 'noSerial' | 'ambiguous' | 'removedDevice' | 'noSsd'

/** Documento enviado no lote. O arquivo fica guardado à parte (document-store), com o mesmo id. */
export interface LoteDocument {
  id: string
  kind: DocKind
  fileName: string
  fileSize: number
  format: DocFormat
  tool?: SanitizationTool
  /** Serial do equipamento lido no documento (no SSD sanitizado em outro equipamento, é o do equipamento usado). */
  serial?: string
  diskSerials?: string[]
  /** Resultado lido (JSON/XML): false = algum disco não foi apagado. */
  passed?: boolean
  /** Equipamento dono; sem = para conferir. */
  equipamentoId?: string
  /** Anexado à mão: SSD deste equipamento sanitizado em outro (o serial lido é o do outro). */
  otherHost?: boolean
  pending?: DocPending
  uploadedAt: string
  userId: string
  userName: string
}

/** Arquivo escolhido e o que foi lido dele (null = não deu para ler). */
export interface DocInput {
  file: File
  read: DocRead | null
}

/** Resultado de um envio: nomes dos arquivos em cada situação. */
export interface DocImportSummary {
  attached: string[]
  pending: string[]
  /** Formato não aceito ou arquivo que não dá para ler. */
  unread: string[]
  /** Mesmo arquivo (nome e tamanho) já enviado neste lote. */
  duplicates: string[]
  /** Não aceito: validação sem equipamento do lote, equipamento já validado ou já com os 2 documentos. */
  rejected: string[]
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
  /** Documentos de sanitização e de validação, na ordem em que foram enviados. */
  documents?: LoteDocument[]
  /** Resultado da instalação do SO (opcional). */
  osInstall?: OsInstall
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
  /** Falta documento de sanitização ou de validação para sair da etapa. */
  | 'docsMissing'
  /** O equipamento já tem os documentos que precisa. */
  | 'deviceFull'
  /** A validação só abre quando todos os equipamentos têm os 2 documentos. */
  | 'locked'
  /** Falta gradear equipamento para sair da etapa Testes + Grade. */
  | 'notGraded'
  /** Há equipamento com o cronômetro rodando na etapa (pare antes de mudar de etapa). */
  | 'timersRunning'
  /** A etapa atual do lote não tem cronômetro (ou o lote já terminou). */
  | 'notTimedStage'
  /** Grade B, C ou D: o equipamento não passa pela Limpeza nem pelas Fotos. */
  | 'notResaleGrade'
  /** Categoria que não passa pelas Fotos (só notebook e MacBook). */
  | 'notPhotoDevice'
  /** Falta foto de algum equipamento para sair da etapa Fotos. */
  | 'photosMissing'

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
  /**
   * Envia documentos: o serial lido de cada um diz a qual equipamento pertence.
   * Com `equipamentoId`, vão todos para ele (SSD sanitizado em outro equipamento).
   */
  importDocuments: (
    loteId: string,
    kind: DocKind,
    inputs: DocInput[],
    by: { id: string; name: string },
    equipamentoId?: string,
  ) => Promise<LoteResult<DocImportSummary>>
  /** Anexa um documento "para conferir" a um equipamento. */
  assignDocument: (loteId: string, docId: string, equipamentoId: string) => LoteResult
  /** Exclui um documento (o arquivo também). */
  removeDocument: (loteId: string, docId: string) => Promise<LoteResult>
  /** Guarda (ou troca) a foto de um espaço do equipamento, na etapa Fotos. */
  setDevicePhoto: (
    loteId: string,
    equipamentoId: string,
    slot: PhotoSlot,
    file: Blob,
    by: { id: string; name: string },
  ) => Promise<LoteResult<Equipamento>>
  /** Bipou a etiqueta: começa o cronômetro do equipamento na etapa atual, ou para o que está rodando. */
  toggleTimer: (
    loteId: string,
    equipamentoId: string,
    by: { id: string; name: string },
  ) => LoteResult<{ equipamento: Equipamento; started: boolean; ms: number }>
  /** Dá (ou troca) a grade do equipamento. */
  setGrade: (loteId: string, equipamentoId: string, grade: Grade, by: { id: string; name: string }) => LoteResult<Equipamento>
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

/** O equipamento tem SSD (resposta Não em "Tem SSD?" = sem; sem resposta = tem). Sem SSD não entra na sanitização. */
export const hasSsd = (e: Equipamento) => e.checks[SSD_QUESTION] !== false

/** Foto de um espaço do equipamento (sem = ainda não tirada). */
export const photoOf = (e: Equipamento, slot: PhotoSlot) => e.photos?.find((p) => p.slot === slot)

/** Quantos equipamentos que passam pelas Fotos já têm as 3; `ready` = todos (pode sair da etapa). */
export function photoStatus(lote: Lote) {
  const eligible = (lote.equipamentos ?? []).filter((e) => !skipsStage(e, PHOTO_STAGE))
  const done = eligible.filter((e) => PHOTO_SLOTS.every((s) => photoOf(e, s))).length
  return { done, total: eligible.length, ready: done === eligible.length }
}

/** Como estão os documentos do lote: quantos equipamentos (com SSD) já têm os 2 e quanto falta de validação. */
export function sanitizationStatus(lote: Lote) {
  const devices = (lote.equipamentos ?? []).filter(hasSsd)
  const docs = lote.documents ?? []
  const ids = new Set(devices.map((e) => e.id))
  const count = new Map<string, number>()
  const validatedIds = new Set<string>()
  for (const d of docs) {
    if (!d.equipamentoId || !ids.has(d.equipamentoId)) continue
    if (d.kind === 'sanitization') count.set(d.equipamentoId, (count.get(d.equipamentoId) ?? 0) + 1)
    else validatedIds.add(d.equipamentoId)
  }
  const complete = devices.filter((e) => (count.get(e.id) ?? 0) >= DOCS_PER_DEVICE).length
  const pending = docs.filter((d) => d.kind === 'sanitization' && !d.equipamentoId).length
  const docsDone = complete === devices.length && pending === 0
  const validationNeeded = validationRequired(devices.length)
  const validated = validatedIds.size
  return {
    /** Documentos de sanitização de cada equipamento. */
    count,
    validatedIds,
    total: devices.length,
    complete,
    pending,
    docsDone,
    validationNeeded,
    validated,
    /** Pode sair da etapa de sanitização. */
    ready: docsDone && validated >= validationNeeded,
  }
}

/** Cronômetro rodando do equipamento na etapa (sem = parado). */
export function runningTimer(e: Equipamento, stage: ProcessingStage) {
  return e.timers?.find((x) => x.stage === stage && !x.to)
}

/** Tempo cronometrado do equipamento na etapa (ms), somando todas as vezes; o que está rodando conta até `now`. */
export function stageTimeMs(e: Equipamento, stage: ProcessingStage, now: number) {
  return (e.timers ?? [])
    .filter((x) => x.stage === stage)
    .reduce((sum, x) => sum + Math.max(0, (x.to ? new Date(x.to).getTime() : now) - new Date(x.from).getTime()), 0)
}

/** Cronômetros da etapa no lote: os que estão rodando (do mais antigo ao mais novo) e quantos já foram feitos. */
export function timerStatus(lote: Lote, stage: ProcessingStage) {
  const devices = lote.equipamentos ?? []
  const running = devices
    .map((equipamento) => ({ equipamento, timer: runningTimer(equipamento, stage) }))
    .filter((x): x is { equipamento: Equipamento; timer: DeviceTimer } => !!x.timer)
    .sort((a, b) => a.timer.from.localeCompare(b.timer.from))
  // quem não passa pela etapa (grade B, C ou D na Limpeza e nas Fotos) não conta
  const eligible = devices.filter((e) => !skipsStage(e, stage))
  const done = eligible.filter((e) => !runningTimer(e, stage) && e.timers?.some((x) => x.stage === stage)).length
  return { running, done, total: eligible.length }
}

/** Quantos equipamentos já têm grade; `done` = todos (pode sair da etapa Testes + Grade). */
export function gradingStatus(lote: Lote) {
  const devices = lote.equipamentos ?? []
  const graded = devices.filter((e) => e.grade).length
  return { graded, total: devices.length, done: graded === devices.length }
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
