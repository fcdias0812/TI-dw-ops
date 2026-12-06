import { useMemo, type ReactNode } from 'react'
import { DEVICE_SPECS, REQUIRED_FIELDS, visibleChecks, type DeviceCheck, type DeviceField } from '../config/devices'
import { isValidISODate, todayISO } from '../lib/dates'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { ClientesContext, useClientes, type ClientesValue } from './clientes-context'
import { findConferido, findSheetRow, flagOf, normType } from './device-lookup'
import {
  LotesContext,
  MIN_ARRIVAL_DATE,
  currentResponsible,
  type Equipamento,
  type Lote,
  type LoteSpreadsheet,
  type LotesValue,
} from './lotes-context'
import { UsersContext, useUsers, type UsersValue } from './users-context'

const LOTES_KEY = 'dwops.lotes'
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
  const [lotes, setLotes] = usePersistentState<Lote[]>(LOTES_KEY, [])

  const value = useMemo<LotesValue>(() => {
    const { clientes } = clientesValue
    const { users } = usersValue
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
        const now = new Date().toISOString()
        const lote: Lote = {
          id: crypto.randomUUID(),
          code,
          clienteId: input.clienteId,
          arrivalDate: input.arrivalDate,
          createdAt: now,
          responsibles: [{ userId: user.id, userName: user.name, from: now }],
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
        if (changes.length === 0) return { ok: true, value: undefined }
        const next = lotes.map((l): Lote => {
          if (l.id !== id) return l
          const updated: Lote = { ...l, code, clienteId: input.clienteId, arrivalDate: input.arrivalDate, spreadsheet: after }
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
        const spec = DEVICE_SPECS[input.category]
        if (!spec) return { ok: false, error: 'invalidDevice' }
        // só as informações da categoria, sem espaços nas pontas
        const info: Partial<Record<DeviceField, string>> = {}
        for (const f of spec.fields) {
          const v = input.info[f]?.trim()
          if (v) info[f] = v
        }
        if (spec.fields.some((f) => REQUIRED_FIELDS.includes(f) && !info[f])) return { ok: false, error: 'invalidDevice' }
        // só as perguntas que apareceram (ex.: Modo AHCI só com senha na BIOS)
        const checks: Partial<Record<DeviceCheck, boolean>> = {}
        for (const c of visibleChecks(input.category, input.checks)) checks[c] = input.checks[c] === true
        if (findConferido(lote.equipamentos, info.serial ?? '') || (info.imei && findConferido(lote.equipamentos, info.imei))) {
          return { ok: false, error: 'duplicateDevice' }
        }
        const sheet = lote.spreadsheet
        const row =
          findSheetRow(sheet, info.serial ?? '', input.category) ?? (info.imei ? findSheetRow(sheet, info.imei, input.category) : undefined)
        const flag = flagOf(sheet, row)
        const equipamento: Equipamento = {
          id: crypto.randomUUID(),
          category: input.category,
          info,
          checks,
          ...(flag ? { flag } : {}),
          ...(row ? { sheetType: row.type } : {}),
          createdAt: new Date().toISOString(),
          userId: by.id,
          userName: by.name,
        }
        const next = lotes.map((l) => (l.id === loteId ? { ...l, equipamentos: [...(l.equipamentos ?? []), equipamento] } : l))
        if (!fitsStorage(next)) return { ok: false, error: 'storageFull' }
        setLotes(next)
        const changes: AuditChange[] = [{ field: 'deviceCategory', after: { t: 'device', v: input.category } }]
        for (const f of spec.fields) {
          const v = info[f]
          if (v) changes.push({ field: f, after: text(v) })
        }
        if (Object.keys(checks).length > 0) changes.push({ field: 'checks', after: { t: 'checks', v: checks } })
        if (flag) changes.push({ field: 'situation', after: { t: 'flag', v: flag } })
        record({ where: 'lotes', action: 'deviceCheckIn', target: lote.code, changes })
        return { ok: true, value: equipamento }
      },
    }
  }, [lotes, setLotes, record, clientesValue, usersValue])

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

  return (
    <ClientesContext.Provider value={clientesWithLots}>
      <UsersContext.Provider value={usersWithLots}>
        <LotesContext.Provider value={value}>{children}</LotesContext.Provider>
      </UsersContext.Provider>
    </ClientesContext.Provider>
  )
}
