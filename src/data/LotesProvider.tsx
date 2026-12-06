import { useMemo, type ReactNode } from 'react'
import { isValidISODate, todayISO } from '../lib/dates'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { ClientesContext, useClientes, type ClientesValue } from './clientes-context'
import { LotesContext, MIN_ARRIVAL_DATE, currentResponsible, type Lote, type LotesValue } from './lotes-context'
import { UsersContext, useUsers, type UsersValue } from './users-context'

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
  const [lotes, setLotes] = usePersistentState<Lote[]>('dwops.lotes', [])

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

    return {
      lotes,

      create(input) {
        const code = input.code.trim()
        if (codeTaken(code)) return { ok: false, error: 'codeTaken' }
        if (!clientes.some((c) => c.id === input.clienteId && c.active)) return { ok: false, error: 'invalidClient' }
        if (!dateOk(input.arrivalDate)) return { ok: false, error: 'invalidDate' }
        const user = activeUser(input.responsibleId)
        if (!user) return { ok: false, error: 'invalidUser' }
        const now = new Date().toISOString()
        const lote: Lote = {
          id: crypto.randomUUID(),
          code,
          clienteId: input.clienteId,
          arrivalDate: input.arrivalDate,
          createdAt: now,
          responsibles: [{ userId: user.id, userName: user.name, from: now }],
        }
        setLotes((prev) => [...prev, lote])
        record({
          where: 'lotes',
          action: 'lotCreate',
          target: code,
          changes: [
            { field: 'code', after: text(code) },
            { field: 'client', after: text(clienteName(lote.clienteId)) },
            { field: 'arrivalDate', after: date(lote.arrivalDate) },
            { field: 'responsible', after: text(user.name) },
          ],
        })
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

        const changes: AuditChange[] = []
        if (code !== current.code) changes.push({ field: 'code', before: text(current.code), after: text(code) })
        if (input.clienteId !== current.clienteId) {
          changes.push({ field: 'client', before: text(clienteName(current.clienteId)), after: text(clienteName(input.clienteId)) })
        }
        if (input.arrivalDate !== current.arrivalDate) {
          changes.push({ field: 'arrivalDate', before: date(current.arrivalDate), after: date(input.arrivalDate) })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setLotes((prev) =>
          prev.map((l) => (l.id === id ? { ...l, code, clienteId: input.clienteId, arrivalDate: input.arrivalDate } : l)),
        )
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
