import { useMemo, type ReactNode } from 'react'
import { REQUIRED_FIELDS, formatDeviceField, type DeviceField } from '../config/devices'
import { isValidISODate, todayISO } from '../lib/dates'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { ClientesContext, useClientes, type ClientesValue } from './clientes-context'
import {
  DevicesContext,
  useDevices,
  visibleQuestions,
  type Answers,
  type DeviceQuestion,
  type DeviceType,
  type DevicesValue,
  type LocalizedName,
} from './devices-context'
import { findConferido, findSheetRow, flagOf, normType } from './device-lookup'
import {
  DOCS_PER_DEVICE,
  GRADING_STAGE,
  PHOTO_STAGE,
  SANITIZATION_STAGE,
  TIMED_STAGES,
  normalizeRoute,
  sameRoute,
  skipReason,
  type ProcessingStage,
} from '../config/processing'
import { normSerial } from '../lib/sanitization-docs'
import { deleteFiles, saveFiles } from './document-store'
import {
  LotesContext,
  MIN_ARRIVAL_DATE,
  currentResponsible,
  loteRoute,
  lockedStages,
  currentStage,
  gradingStatus,
  hasSsd,
  runningTimer,
  timerStatus,
  photoStatus,
  sanitizationStatus,
  stagePeriods,
  type DocImportSummary,
  type Equipamento,
  type DeviceTimer,
  type DevicePhoto,
  type LoteDocument,
  type EquipamentoInput,
  type Lote,
  type LoteSpreadsheet,
  type LotesValue,
} from './lotes-context'
import { UsersContext, useUsers, type UsersValue } from './users-context'

const LOTES_KEY = 'dwops.lotes'

/**
 * Equipamento como vai ser gravado: só as informações da categoria, já no
 * jeito certo de escrever (serial em maiúsculas etc.), e só as perguntas que
 * apareceram (ex.: Modo AHCI só sem senha na BIOS). Sem o obrigatório = null.
 */
function cleanDevice(types: DeviceType[], questions: DeviceQuestion[], input: EquipamentoInput) {
  const spec = types.find((t) => t.id === input.category)
  if (!spec) return null
  const info: Partial<Record<DeviceField, string>> = {}
  for (const f of spec.fields) {
    const v = formatDeviceField(f, input.info[f] ?? '')
    if (v) info[f] = v
  }
  if (spec.fields.some((f) => REQUIRED_FIELDS.includes(f) && !info[f])) return null
  const checks: Answers = {}
  for (const q of visibleQuestions(types, questions, input.category, input.checks)) checks[q.id] = input.checks[q.id] === true
  return { spec, info, checks }
}

/** Serial ou IMEI que outro equipamento do lote já usa. */
function takenBy(equipamentos: Equipamento[], info: Partial<Record<DeviceField, string>>) {
  return !!findConferido(equipamentos, info.serial ?? '') || (!!info.imei && !!findConferido(equipamentos, info.imei))
}

/** Linha da lista do cliente pelo serial ou, se não achar, pelo IMEI. */
function sheetRowOf(sheet: LoteSpreadsheet | undefined, withImei: boolean, info: Partial<Record<DeviceField, string>>) {
  return findSheetRow(sheet, info.serial ?? '', withImei) ?? (info.imei ? findSheetRow(sheet, info.imei, withImei) : undefined)
}

function sameChecks(a: Answers, b: Answers) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((k) => a[k] === b[k])
}
/** Teste de folga: depois de gravar, ainda precisa caber ~1 milhão de caracteres (auditoria e demais dados). */
const RESERVE_KEY = 'dwops.__reserve'
const RESERVE_CHARS = 1_000_000

/**
 * Grava a lista nova já agora, para saber se cabe no navegador (a planilha do
 * cliente pode ser grande). Não cabendo, volta o que estava e avisa.
 */
function fitsStorage(next: Lote[]) {
  const previous = localStorage.getItem(LOTES_KEY)
  try {
    localStorage.setItem(LOTES_KEY, JSON.stringify(next))
    localStorage.setItem(RESERVE_KEY, 'x'.repeat(RESERVE_CHARS))
    localStorage.removeItem(RESERVE_KEY)
    return true
  } catch {
    localStorage.removeItem(RESERVE_KEY)
    try {
      if (previous === null) localStorage.removeItem(LOTES_KEY)
      else localStorage.setItem(LOTES_KEY, previous)
    } catch {
      // voltar ao valor anterior ocupa menos espaço; se falhar, o estado em memória continua o anterior
    }
    return false
  }
}

/** Mesma planilha (mesmo arquivo, aba e colunas)? */
const sameFile = (a?: LoteSpreadsheet, b?: LoteSpreadsheet) =>
  a?.fileName === b?.fileName &&
  a?.importedAt === b?.importedAt &&
  a?.sheet === b?.sheet &&
  a?.headerRow === b?.headerRow &&
  a?.typeColumn === b?.typeColumn &&
  JSON.stringify(a?.columns) === JSON.stringify(b?.columns)

const sameTypes = (a: string[] = [], b: string[] = []) =>
  a.length === b.length && a.every((x) => b.some((y) => normType(x) === normType(y)))

/** Código sem diferença de maiúsculas, acentos e espaços nas pontas. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/**
 * PROTÓTIPO: lotes guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda — as telas continuam iguais.
 * Toda mudança é registrada na auditoria.
 *
 * Fica por dentro de Clientes e Usuários (usa os nomes deles) e devolve para
 * as telas as mesmas listas, só que sabendo dos lotes: cliente com lote não
 * pode ser excluído, e quem já foi responsável por um lote também não.
 */
export function LotesProvider({ children }: { children: ReactNode }) {
  const { record } = useAudit()
  const clientesValue = useClientes()
  const usersValue = useUsers()
  const devicesValue = useDevices()
  const [lotes, setLotes] = usePersistentState<Lote[]>(LOTES_KEY, [])

  const value = useMemo<LotesValue>(() => {
    const { clientes } = clientesValue
    const { users } = usersValue
    const { types, questions } = devicesValue
    // nomes como estão agora, guardados na auditoria (a categoria ou a pergunta pode mudar depois)
    const deviceValue = (id: string): AuditValue => {
      const name = types.find((t) => t.id === id)?.name
      return name ? { t: 'device', v: id, name } : { t: 'device', v: id }
    }
    const checksValue = (v: Answers): AuditValue => {
      const labels: Record<string, LocalizedName> = {}
      for (const id of Object.keys(v)) {
        const q = questions.find((x) => x.id === id)
        if (q) labels[id] = q.text
      }
      return { t: 'checks', v, labels }
    }
    const find = (id: string) => lotes.find((l) => l.id === id)
    const codeTaken = (code: string, exceptId?: string) => lotes.some((l) => l.id !== exceptId && plain(l.code) === plain(code))
    const clienteName = (id: string) => clientes.find((c) => c.id === id)?.name ?? id
    const activeUser = (id: string) => users.find((u) => u.id === id && u.active)
    // nome de agora (a pessoa pode ter sido renomeada depois que o período começou)
    const personName = (id: string, fallback: string) => users.find((u) => u.id === id)?.name ?? fallback
    const dateOk = (d: string) => isValidISODate(d) && d >= MIN_ARRIVAL_DATE && d <= todayISO()

    // valores como estão agora, para a auditoria
    const text = (v: string): AuditValue => ({ t: 'text', v })
    const date = (v: string): AuditValue => ({ t: 'date', v })
    const file = (s: LoteSpreadsheet): AuditValue => ({ t: 'file', name: s.fileName, at: s.importedAt })
    const list = (v: string[]): AuditValue => ({ t: 'list', v })
    const noTypes = (s?: LoteSpreadsheet) => !!s && s.receiveTypes.length === 0
    const stagesValue = (v: ProcessingStage[]): AuditValue => ({ t: 'stages', v })

    return {
      lotes,

      create(input) {
        const code = input.code.trim()
        if (codeTaken(code)) return { ok: false, error: 'codeTaken' }
        if (!clientes.some((c) => c.id === input.clienteId && c.active)) return { ok: false, error: 'invalidClient' }
        if (!dateOk(input.arrivalDate)) return { ok: false, error: 'invalidDate' }
        const user = activeUser(input.responsibleId)
        if (!user) return { ok: false, error: 'invalidUser' }
        if (noTypes(input.spreadsheet)) return { ok: false, error: 'noReceiveTypes' }
        const route = normalizeRoute(input.route)
        const now = new Date().toISOString()
        const lote: Lote = {
          id: crypto.randomUUID(),
          code,
          clienteId: input.clienteId,
          arrivalDate: input.arrivalDate,
          createdAt: now,
          responsibles: [{ userId: user.id, userName: user.name, from: now }],
          // todo lote começa na Conferência, no cadastro
          stages: [{ stage: 'conferencia', from: now }],
          route,
          ...(input.spreadsheet ? { spreadsheet: input.spreadsheet } : {}),
        }
        const next = [...lotes, lote]
        if (!fitsStorage(next)) return { ok: false, error: 'storageFull' }
        setLotes(next)
        const changes: AuditChange[] = [
          { field: 'code', after: text(code) },
          { field: 'client', after: text(clienteName(lote.clienteId)) },
          { field: 'arrivalDate', after: date(lote.arrivalDate) },
          { field: 'responsible', after: text(user.name) },
          { field: 'stages', after: stagesValue(route) },
        ]
        if (input.spreadsheet) {
          changes.push({ field: 'spreadsheet', after: file(input.spreadsheet) })
          changes.push({ field: 'receiveTypes', after: list(input.spreadsheet.receiveTypes) })
        }
        record({ where: 'lotes', action: 'lotCreate', target: code, changes })
        return { ok: true, value: lote }
      },

      update(id, input) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        const code = input.code.trim()
        if (codeTaken(code, id)) return { ok: false, error: 'codeTaken' }
        // cliente que ficou inativo continua valendo no lote que já era dele
        const clienteOk = clientes.some((c) => c.id === input.clienteId && (c.active || c.id === current.clienteId))
        if (!clienteOk) return { ok: false, error: 'invalidClient' }
        if (!dateOk(input.arrivalDate)) return { ok: false, error: 'invalidDate' }
        if (noTypes(input.spreadsheet)) return { ok: false, error: 'noReceiveTypes' }
        // etapas que o lote já passou (ou deixou para trás) não entram nem saem
        const routeBefore = loteRoute(current)
        const route = normalizeRoute(input.route)
        for (const s of lockedStages(current)) {
          if (routeBefore.includes(s) !== route.includes(s)) return { ok: false, error: 'invalidRoute' }
        }

        const changes: AuditChange[] = []
        if (code !== current.code) changes.push({ field: 'code', before: text(current.code), after: text(code) })
        if (input.clienteId !== current.clienteId) {
          changes.push({ field: 'client', before: text(clienteName(current.clienteId)), after: text(clienteName(input.clienteId)) })
        }
        if (input.arrivalDate !== current.arrivalDate) {
          changes.push({ field: 'arrivalDate', before: date(current.arrivalDate), after: date(input.arrivalDate) })
        }
        const before = current.spreadsheet
        const after = input.spreadsheet
        if (!sameFile(before, after)) {
          changes.push({ field: 'spreadsheet', before: before && file(before), after: after && file(after) })
        }
        if (!sameTypes(before?.receiveTypes, after?.receiveTypes)) {
          changes.push({ field: 'receiveTypes', before: before && list(before.receiveTypes), after: after && list(after.receiveTypes) })
        }
        if (!sameRoute(routeBefore, route)) changes.push({ field: 'stages', before: stagesValue(routeBefore), after: stagesValue(route) })
        if (changes.length === 0) return { ok: true, value: undefined }
        const next = lotes.map((l): Lote => {
          if (l.id !== id) return l
          const updated: Lote = { ...l, code, clienteId: input.clienteId, arrivalDate: input.arrivalDate, spreadsheet: after, route }
          if (!after) delete updated.spreadsheet
          return updated
        })
        if (!fitsStorage(next)) return { ok: false, error: 'storageFull' }
        setLotes(next)
        record({ where: 'lotes', action: 'lotUpdate', target: current.code, changes })
        return { ok: true, value: undefined }
      },

      setResponsible(id, userId) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        const before = currentResponsible(current)
        if (before?.userId === userId) return { ok: false, error: 'sameResponsible' }
        const user = activeUser(userId)
        if (!user) return { ok: false, error: 'invalidUser' }
        const now = new Date().toISOString()
        // fecha o período de quem estava e abre o do novo, no mesmo instante
        const responsibles = [
          ...current.responsibles.map((p) => (p.to ? p : { ...p, to: now })),
          { userId: user.id, userName: user.name, from: now },
        ]
        setLotes((prev) => prev.map((l) => (l.id === id ? { ...l, responsibles } : l)))
        record({
          where: 'lotes',
          action: 'lotResponsible',
          target: current.code,
          changes: [{ field: 'responsible', before: before ? text(personName(before.userId, before.userName)) : undefined, after: text(user.name) }],
        })
        return { ok: true, value: undefined }
      },

      addEquipamento(loteId, input, by) {
        const lote = find(loteId)
        if (!lote) return { ok: false, error: 'notFound' }
        const clean = cleanDevice(types, questions, input)
        if (!clean) return { ok: false, error: 'invalidDevice' }
        const { spec, info, checks } = clean
        if (takenBy(lote.equipamentos ?? [], info)) return { ok: false, error: 'duplicateDevice' }
        const row = sheetRowOf(lote.spreadsheet, spec.fields.includes('imei'), info)
        const flag = flagOf(lote.spreadsheet, row)
        const equipamento: Equipamento = {
          id: crypto.randomUUID(),
          category: input.category,
          info,
          checks,
          ...(flag ? { flag } : {}),
          ...(row ? { sheetType: row.type } : {}),
          ...(input.startedAt ? { startedAt: input.startedAt } : {}),
          createdAt: new Date().toISOString(),
          userId: by.id,
          userName: by.name,
        }
        const next = lotes.map((l) => (l.id === loteId ? { ...l, equipamentos: [...(l.equipamentos ?? []), equipamento] } : l))
        if (!fitsStorage(next)) return { ok: false, error: 'storageFull' }
        setLotes(next)
        const changes: AuditChange[] = [{ field: 'deviceCategory', after: deviceValue(input.category) }]
        for (const f of spec.fields) {
          const v = info[f]
          if (v) changes.push({ field: f, after: text(v) })
        }
        if (Object.keys(checks).length > 0) changes.push({ field: 'checks', after: checksValue(checks) })
        if (flag) changes.push({ field: 'situation', after: { t: 'flag', v: flag } })
        record({ where: 'lotes', action: 'deviceCheckIn', target: lote.code, changes })
        return { ok: true, value: equipamento }
      },

      advanceStage(loteId, by) {
        const lote = find(loteId)
        if (!lote) return { ok: false, error: 'notFound' }
        const periods = stagePeriods(lote)
        const current = periods[periods.length - 1].stage
        const route = loteRoute(lote)
        const next = route[route.indexOf(current) + 1]
        if (lote.finishedAt || !next) return { ok: false, error: 'invalidStage' }
        // da sanitização só sai com os documentos e a validação enviados
        if (current === SANITIZATION_STAGE && !sanitizationStatus(lote).ready) return { ok: false, error: 'docsMissing' }
        // dos testes só sai com todos os equipamentos gradeados
        if (current === GRADING_STAGE && !gradingStatus(lote).done) return { ok: false, error: 'notGraded' }
        // das fotos só sai com as 3 fotos de cada equipamento que passa por ela
        if (current === PHOTO_STAGE && !photoStatus(lote).ready) return { ok: false, error: 'photosMissing' }
        // nenhum cronômetro fica aberto ao trocar de etapa
        if (timerStatus(lote, current).running.length > 0) return { ok: false, error: 'timersRunning' }
        const now = new Date().toISOString()
        const stages = [...periods.map((p) => (p.to ? p : { ...p, to: now })), { stage: next, from: now, byId: by.id, byName: by.name }]
        setLotes((prev) => prev.map((l) => (l.id === loteId ? { ...l, stages } : l)))
        record({
          where: 'lotes',
          action: 'lotStageAdvance',
          target: lote.code,
          changes: [{ field: 'stage', before: { t: 'stage', v: current }, after: { t: 'stage', v: next } }],
        })
        return { ok: true, value: undefined }
      },

      returnStage(loteId, stage, note, by) {
        const lote = find(loteId)
        if (!lote) return { ok: false, error: 'notFound' }
        const text_ = note.trim()
        if (!text_) return { ok: false, error: 'noteRequired' }
        const periods = stagePeriods(lote)
        if (!lote.finishedAt && timerStatus(lote, periods[periods.length - 1].stage).running.length > 0) {
          return { ok: false, error: 'timersRunning' }
        }
        const current = periods[periods.length - 1].stage
        // para trás; no lote finalizado, também pode reabrir na mesma etapa
        const route = loteRoute(lote)
        const ok = route.includes(stage) && (route.indexOf(stage) < route.indexOf(current) || (!!lote.finishedAt && stage === current))
        if (!ok) return { ok: false, error: 'invalidStage' }
        const now = new Date().toISOString()
        const stages = [
          ...periods.map((p) => (p.to ? p : { ...p, to: now })),
          { stage, from: now, byId: by.id, byName: by.name, note: text_ },
        ]
        setLotes((prev) =>
          prev.map((l) => {
            if (l.id !== loteId) return l
            const updated: Lote = { ...l, stages }
            delete updated.finishedAt
            delete updated.finishedBy
            return updated
          }),
        )
        record({
          where: 'lotes',
          action: 'lotStageReturn',
          target: lote.code,
          changes: [
            { field: 'stage', before: { t: 'stage', v: lote.finishedAt ? 'finished' : current }, after: { t: 'stage', v: stage } },
            { field: 'note', after: text(text_) },
          ],
        })
        return { ok: true, value: undefined }
      },

      finishLote(loteId, by) {
        const lote = find(loteId)
        if (!lote) return { ok: false, error: 'notFound' }
        const periods = stagePeriods(lote)
        const current = periods[periods.length - 1].stage
        const route = loteRoute(lote)
        if (lote.finishedAt || current !== route[route.length - 1]) return { ok: false, error: 'invalidStage' }
        const now = new Date().toISOString()
        const stages = periods.map((p) => (p.to ? p : { ...p, to: now }))
        setLotes((prev) => prev.map((l) => (l.id === loteId ? { ...l, stages, finishedAt: now, finishedBy: { id: by.id, name: by.name } } : l)))
        record({
          where: 'lotes',
          action: 'lotFinish',
          target: lote.code,
          changes: [{ field: 'stage', before: { t: 'stage', v: current }, after: { t: 'stage', v: 'finished' } }],
        })
        return { ok: true, value: undefined }
      },

      updateEquipamento(loteId, equipamentoId, input) {
        const lote = find(loteId)
        const current = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !current) return { ok: false, error: 'notFound' }
        const clean = cleanDevice(types, questions, input)
        if (!clean) return { ok: false, error: 'invalidDevice' }
        const { info, checks } = clean
        const others = (lote.equipamentos ?? []).filter((e) => e.id !== equipamentoId)
        if (takenBy(others, info)) return { ok: false, error: 'duplicateDevice' }
        // com serial/IMEI corrigido, procura de novo na lista do cliente
        const row = sheetRowOf(lote.spreadsheet, clean.spec.fields.includes('imei'), info)
        const flag = flagOf(lote.spreadsheet, row)

        const changes: AuditChange[] = []
        if (current.category !== input.category) {
          changes.push({ field: 'deviceCategory', before: deviceValue(current.category), after: deviceValue(input.category) })
        }
        // informações que estavam gravadas e as que a categoria pede agora
        const fields = new Set<DeviceField>([...(Object.keys(current.info) as DeviceField[]), ...clean.spec.fields])
        for (const f of fields) {
          const before = current.info[f]
          const after = info[f]
          if (before !== after) changes.push({ field: f, before: before ? text(before) : undefined, after: after ? text(after) : undefined })
        }
        if (!sameChecks(current.checks, checks)) {
          changes.push({ field: 'checks', before: checksValue(current.checks), after: checksValue(checks) })
        }
        if (current.flag !== flag) {
          changes.push({
            field: 'situation',
            before: current.flag ? { t: 'flag', v: current.flag } : undefined,
            after: flag ? { t: 'flag', v: flag } : undefined,
          })
        }
        if (changes.length === 0) return { ok: true, value: current }

        const updated: Equipamento = { ...current, category: input.category, info, checks }
        delete updated.flag
        delete updated.sheetType
        if (flag) updated.flag = flag
        if (row) updated.sheetType = row.type
        // passou a não ter SSD: os documentos de sanitização dele voltam para conferir
        const lostSsd = hasSsd(current) && !hasSsd(updated)
        const next = lotes.map((l) =>
          l.id === loteId
            ? {
                ...l,
                equipamentos: (l.equipamentos ?? []).map((e) => (e.id === equipamentoId ? updated : e)),
                ...(lostSsd && l.documents
                  ? {
                      documents: l.documents.map((d): LoteDocument => {
                        if (d.equipamentoId !== equipamentoId || d.kind !== 'sanitization') return d
                        const moved: LoteDocument = { ...d, pending: 'noSsd' }
                        delete moved.equipamentoId
                        delete moved.otherHost
                        return moved
                      }),
                    }
                  : {}),
              }
            : l,
        )
        if (!fitsStorage(next)) return { ok: false, error: 'storageFull' }
        setLotes(next)
        record({ where: 'lotes', action: 'deviceUpdate', target: lote.code, changes })
        return { ok: true, value: updated }
      },

      removeEquipamento(loteId, equipamentoId) {
        const lote = find(loteId)
        const current = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !current) return { ok: false, error: 'notFound' }
        // documentos de sanitização dele voltam para conferir; os de validação saem
        const gone = (lote.documents ?? []).filter((d) => d.equipamentoId === equipamentoId && d.kind === 'validation').map((d) => d.id)
        setLotes((prev) =>
          prev.map((l) =>
            l.id === loteId
              ? {
                  ...l,
                  equipamentos: (l.equipamentos ?? []).filter((e) => e.id !== equipamentoId),
                  documents: (l.documents ?? [])
                    .filter((d) => !gone.includes(d.id))
                    .map((d): LoteDocument => {
                      if (d.equipamentoId !== equipamentoId) return d
                      const moved: LoteDocument = { ...d, pending: 'removedDevice' }
                      delete moved.equipamentoId
                      delete moved.otherHost
                      return moved
                    }),
                }
              : l,
          ),
        )
        // as fotos dele também saem
        void deleteFiles([...gone, ...(current.photos ?? []).map((p) => p.fileId)]).catch(() => undefined)
        // o que o equipamento tinha, para ficar registrado
        const changes: AuditChange[] = [{ field: 'deviceCategory', before: deviceValue(current.category) }]
        for (const [f, v] of Object.entries(current.info) as [DeviceField, string | undefined][]) {
          if (v) changes.push({ field: f, before: text(v) })
        }
        if (Object.keys(current.checks).length > 0) changes.push({ field: 'checks', before: checksValue(current.checks) })
        if (current.flag) changes.push({ field: 'situation', before: { t: 'flag', v: current.flag } })
        record({ where: 'lotes', action: 'deviceDelete', target: lote.code, changes })
        return { ok: true, value: undefined }
      },

      async importDocuments(loteId, kind, inputs, by, equipamentoId) {
        const lote = find(loteId)
        if (!lote) return { ok: false, error: 'notFound' }
        const devices = lote.equipamentos ?? []
        const target = equipamentoId ? devices.find((e) => e.id === equipamentoId) : undefined
        if (equipamentoId && !target) return { ok: false, error: 'notFound' }
        // equipamento sem SSD não tem documentos de sanitização
        if (target && !hasSsd(target)) return { ok: false, error: 'invalidDevice' }
        const status = sanitizationStatus(lote)
        if (kind === 'validation' && !status.docsDone) return { ok: false, error: 'locked' }

        const summary: DocImportSummary = { attached: [], pending: [], unread: [], duplicates: [], rejected: [] }
        const counts = new Map(status.count)
        const validated = new Set(status.validatedIds)
        const existing = lote.documents ?? []
        const added: LoteDocument[] = []
        const files: { id: string; file: Blob }[] = []
        const now = new Date().toISOString()
        const serialOf = (e: Equipamento) => normSerial(e.info.serial)
        // seriais lidos dos JSON/XML deste envio: no PDF do SSD trocado, dizem qual é o equipamento usado
        const dataSerials = inputs.map((i) => i.read?.systemSerial).filter((s): s is string => !!s)

        for (const { file, read } of inputs) {
          const name = file.name
          if (!read) {
            summary.unread.push(name)
            continue
          }
          const same = (d: { fileName: string; fileSize: number; kind: string }) => d.fileName === name && d.fileSize === file.size && d.kind === kind
          if (existing.some(same) || added.some(same)) {
            summary.duplicates.push(name)
            continue
          }

          // serial lido: campo do JSON/XML; no PDF, o serial de um equipamento do lote achado no texto
          let serial = read.systemSerial
          let owner: Equipamento | undefined
          let pending: LoteDocument['pending']
          if (target) {
            owner = target
            serial ??= dataSerials.find((s) => read.tokens.includes(normSerial(s))) ?? (read.tokens.includes(serialOf(target)) ? target.info.serial : undefined)
          } else if (serial) {
            owner = devices.find((e) => serialOf(e) === normSerial(serial))
            if (!owner) pending = 'notInLot'
          } else {
            const found = devices.filter((e) => serialOf(e) && read.tokens.includes(serialOf(e)))
            if (found.length === 1) {
              owner = found[0]
              serial = owner.info.serial
            } else pending = found.length > 1 ? 'ambiguous' : 'noSerial'
          }
          // serial de um equipamento sem SSD: ele pode ter recebido o SSD de outro, então vai para conferir
          if (owner && !hasSsd(owner)) {
            owner = undefined
            pending = 'noSsd'
          }

          if (kind === 'validation') {
            // 1 por equipamento, sempre de um equipamento do lote
            if (!owner || validated.has(owner.id)) {
              summary.rejected.push(name)
              continue
            }
            validated.add(owner.id)
          } else if (owner && (counts.get(owner.id) ?? 0) >= DOCS_PER_DEVICE) {
            // equipamento já com os 2: o escolhido à mão não recebe mais; o achado pelo serial vai para conferir
            if (target) {
              summary.rejected.push(name)
              continue
            }
            owner = undefined
            pending = 'full'
          }
          if (owner && kind === 'sanitization') counts.set(owner.id, (counts.get(owner.id) ?? 0) + 1)

          const doc: LoteDocument = {
            id: crypto.randomUUID(),
            kind,
            fileName: name,
            fileSize: file.size,
            format: read.format,
            ...(read.tool ? { tool: read.tool } : {}),
            ...(serial ? { serial } : {}),
            ...(read.diskSerials.length > 0 ? { diskSerials: read.diskSerials } : {}),
            ...(read.passed !== undefined ? { passed: read.passed } : {}),
            ...(owner ? { equipamentoId: owner.id } : { pending }),
            ...(target && serial && normSerial(serial) !== serialOf(target) ? { otherHost: true } : {}),
            uploadedAt: now,
            userId: by.id,
            userName: by.name,
          }
          added.push(doc)
          files.push({ id: doc.id, file })
          ;(owner ? summary.attached : summary.pending).push(name)
        }

        if (added.length === 0) return { ok: true, value: summary }
        try {
          await saveFiles(files)
        } catch {
          return { ok: false, error: 'storageFull' }
        }
        setLotes((prev) => prev.map((l) => (l.id === loteId ? { ...l, documents: [...(l.documents ?? []), ...added] } : l)))
        const deviceSerial = (id?: string) => devices.find((e) => e.id === id)?.info.serial
        record({
          where: 'lotes',
          action: kind === 'validation' ? 'validationImport' : 'docImport',
          target: lote.code,
          changes: added.map((d) => ({
            field: kind === 'validation' ? 'validationDocument' : 'document',
            after: { t: 'doc', name: d.fileName, device: deviceSerial(d.equipamentoId), host: d.otherHost ? d.serial : undefined },
          })),
        })
        return { ok: true, value: summary }
      },

      assignDocument(loteId, docId, equipamentoId) {
        const lote = find(loteId)
        const doc = lote?.documents?.find((d) => d.id === docId)
        const device = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !doc || !device || doc.equipamentoId) return { ok: false, error: 'notFound' }
        if (!hasSsd(device)) return { ok: false, error: 'invalidDevice' }
        if ((sanitizationStatus(lote).count.get(equipamentoId) ?? 0) >= DOCS_PER_DEVICE) return { ok: false, error: 'deviceFull' }
        // serial lido diferente do equipamento: SSD sanitizado em outro equipamento
        const otherHost = !!doc.serial && normSerial(doc.serial) !== normSerial(device.info.serial)
        setLotes((prev) =>
          prev.map((l) =>
            l.id === loteId
              ? {
                  ...l,
                  documents: (l.documents ?? []).map((d): LoteDocument => {
                    if (d.id !== docId) return d
                    const next: LoteDocument = { ...d, equipamentoId, ...(otherHost ? { otherHost } : {}) }
                    delete next.pending
                    return next
                  }),
                }
              : l,
          ),
        )
        record({
          where: 'lotes',
          action: 'docAssign',
          target: lote.code,
          changes: [
            {
              field: 'document',
              before: { t: 'doc', name: doc.fileName },
              after: { t: 'doc', name: doc.fileName, device: device.info.serial, host: otherHost ? doc.serial : undefined },
            },
          ],
        })
        return { ok: true, value: undefined }
      },

      async setDevicePhoto(loteId, equipamentoId, slot, file, by) {
        const lote = find(loteId)
        const current = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !current) return { ok: false, error: 'notFound' }
        if (lote.finishedAt || currentStage(lote) !== PHOTO_STAGE) return { ok: false, error: 'invalidStage' }
        const skip = skipReason(current, PHOTO_STAGE)
        if (skip) return { ok: false, error: skip === 'grade' ? 'notResaleGrade' : 'notPhotoDevice' }
        const photo: DevicePhoto = { slot, fileId: crypto.randomUUID(), type: file.type, size: file.size, at: new Date().toISOString(), by }
        try {
          await saveFiles([{ id: photo.fileId, file }])
        } catch {
          return { ok: false, error: 'storageFull' }
        }
        const old = current.photos?.find((p) => p.slot === slot)
        const updated: Equipamento = {
          ...current,
          photos: [...(current.photos ?? []).filter((p) => p.slot !== slot), photo].sort((a, b) => a.slot - b.slot),
        }
        setLotes((prev) =>
          prev.map((l) =>
            l.id === loteId ? { ...l, equipamentos: (l.equipamentos ?? []).map((e) => (e.id === equipamentoId ? updated : e)) } : l,
          ),
        )
        if (old) void deleteFiles([old.fileId]).catch(() => undefined)
        const serial = current.info.serial ?? current.info.imei ?? ''
        record({
          where: 'lotes',
          action: 'devicePhoto',
          target: lote.code,
          changes: [
            {
              field: 'photo',
              before: old ? { t: 'photo', serial, slot, at: old.at } : undefined,
              after: { t: 'photo', serial, slot, at: photo.at },
            },
          ],
        })
        return { ok: true, value: updated }
      },

      toggleTimer(loteId, equipamentoId, by) {
        const lote = find(loteId)
        const current = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !current) return { ok: false, error: 'notFound' }
        const stage = currentStage(lote)
        if (lote.finishedAt || !TIMED_STAGES.includes(stage)) return { ok: false, error: 'notTimedStage' }
        const now = new Date().toISOString()
        const running = runningTimer(current, stage)
        // grade B, C ou D não começa na Limpeza nem nas Fotos, e só notebook e MacBook tiram fotos
        // (parar o que já roda, pode)
        const skip = running ? undefined : skipReason(current, stage)
        if (skip) return { ok: false, error: skip === 'grade' ? 'notResaleGrade' : 'notPhotoDevice' }
        const timers: DeviceTimer[] = running
          ? (current.timers ?? []).map((x) => (x === running ? { ...x, to: now, ...(by.id !== x.by.id ? { stoppedBy: by } : {}) } : x))
          : [...(current.timers ?? []), { stage, from: now, by }]
        const updated: Equipamento = { ...current, timers }
        setLotes((prev) =>
          prev.map((l) =>
            l.id === loteId ? { ...l, equipamentos: (l.equipamentos ?? []).map((e) => (e.id === equipamentoId ? updated : e)) } : l,
          ),
        )
        const ms = running ? new Date(now).getTime() - new Date(running.from).getTime() : 0
        const serial = current.info.serial ?? current.info.imei ?? '—'
        record({
          where: 'lotes',
          action: running ? 'deviceTimerStop' : 'deviceTimerStart',
          target: lote.code,
          changes: [{ field: 'timer', after: { t: 'timer', serial, stage, ...(running ? { ms } : {}) } }],
        })
        return { ok: true, value: { equipamento: updated, started: !running, ms } }
      },

      setGrade(loteId, equipamentoId, grade, by) {
        const lote = find(loteId)
        const current = lote?.equipamentos?.find((e) => e.id === equipamentoId)
        if (!lote || !current) return { ok: false, error: 'notFound' }
        if (current.grade === grade) return { ok: true, value: current }
        const updated: Equipamento = { ...current, grade, gradedAt: new Date().toISOString(), gradedBy: by }
        setLotes((prev) =>
          prev.map((l) =>
            l.id === loteId ? { ...l, equipamentos: (l.equipamentos ?? []).map((e) => (e.id === equipamentoId ? updated : e)) } : l,
          ),
        )
        record({
          where: 'lotes',
          action: 'deviceGrade',
          target: lote.code,
          changes: [
            {
              field: 'grade',
              before: current.grade ? { t: 'text', v: `${current.info.serial ?? '—'}: ${current.grade}` } : undefined,
              after: { t: 'text', v: `${current.info.serial ?? '—'}: ${grade}` },
            },
          ],
        })
        return { ok: true, value: updated }
      },

      async removeDocument(loteId, docId) {
        const lote = find(loteId)
        const doc = lote?.documents?.find((d) => d.id === docId)
        if (!lote || !doc) return { ok: false, error: 'notFound' }
        try {
          await deleteFiles([docId])
        } catch {
          // o arquivo pode já não estar no navegador: o registro sai do mesmo jeito
        }
        setLotes((prev) => prev.map((l) => (l.id === loteId ? { ...l, documents: (l.documents ?? []).filter((d) => d.id !== docId) } : l)))
        const device = lote.equipamentos?.find((e) => e.id === doc.equipamentoId)?.info.serial
        record({
          where: 'lotes',
          action: 'docDelete',
          target: lote.code,
          changes: [
            {
              field: doc.kind === 'validation' ? 'validationDocument' : 'document',
              before: { t: 'doc', name: doc.fileName, device, host: doc.otherHost ? doc.serial : undefined },
            },
          ],
        })
        return { ok: true, value: undefined }
      },
    }
  }, [lotes, setLotes, record, clientesValue, usersValue, devicesValue])

  // Clientes e Usuários "sabendo" dos lotes (as telas usam useClientes/useUsers como sempre)
  const clientesWithLots = useMemo<ClientesValue>(() => {
    const inUse = (id: string) => lotes.some((l) => l.clienteId === id)
    return {
      ...clientesValue,
      inUse,
      remove: (id) => (inUse(id) ? { ok: false, error: 'inUse' } : clientesValue.remove(id)),
    }
  }, [clientesValue, lotes])

  const usersWithLots = useMemo<UsersValue>(() => {
    const periods = (id: string) => lotes.reduce((n, l) => n + l.responsibles.filter((p) => p.userId === id).length, 0)
    const recordsOf = (id: string) => usersValue.recordsOf(id) + periods(id)
    return {
      ...usersValue,
      recordsOf,
      remove: (id) => (periods(id) > 0 ? { ok: false, error: 'hasRecords' } : usersValue.remove(id)),
    }
  }, [usersValue, lotes])

  // Dispositivos "sabendo" dos lotes: categoria com equipamento conferido não é excluída,
  // nem pergunta já respondida
  const devicesWithLots = useMemo<DevicesValue>(() => {
    const typeInUse = (id: string) => lotes.some((l) => l.equipamentos?.some((e) => e.category === id))
    const questionInUse = (id: string) =>
      devicesValue.questionInUse(id) || lotes.some((l) => l.equipamentos?.some((e) => e.checks[id] !== undefined))
    return {
      ...devicesValue,
      typeInUse,
      questionInUse,
      removeType: (id) => (typeInUse(id) ? { ok: false, error: 'inUse' } : devicesValue.removeType(id)),
      removeQuestion: (id) => (questionInUse(id) ? { ok: false, error: 'inUse' } : devicesValue.removeQuestion(id)),
    }
  }, [devicesValue, lotes])

  return (
    <ClientesContext.Provider value={clientesWithLots}>
      <UsersContext.Provider value={usersWithLots}>
        <DevicesContext.Provider value={devicesWithLots}>
          <LotesContext.Provider value={value}>{children}</LotesContext.Provider>
        </DevicesContext.Provider>
      </UsersContext.Provider>
    </ClientesContext.Provider>
  )
}
