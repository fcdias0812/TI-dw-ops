import { useMemo, type ReactNode } from 'react'
import { api } from './api'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { useCargos } from './cargos-context'
import { generatePassword } from './password'
import { store, useCollection } from './server-store'
import { normalizeLogin, UsersContext, type Result, type User, type UserInput, type UsersValue } from './users-context'

const NONE: User[] = []

/** A senha vai direto para o servidor (que guarda só o hash), depois da gravação do usuário. */
const sendPassword = (id: string, password: string) =>
  store.after(async () => {
    await api('POST', `/api/users/${encodeURIComponent(id)}/password`, { password })
  })

/**
 * Usuários guardados no servidor. Os de exemplo (src/data/seed-users.ts) o próprio servidor cria
 * no primeiro uso. Senhas nunca ficam no navegador: só vão para o servidor ao cadastrar ou
 * redefinir. Toda mudança vai para a auditoria.
 */
export function UsersProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useCollection<User>('users', NONE)
  const { record } = useAudit()
  const { cargos } = useCargos()

  const value = useMemo<UsersValue>(() => {
    const list = users
    const loginTaken = (login: string, exceptId?: string) =>
      list.some((u) => u.id !== exceptId && normalizeLogin(u.login) === normalizeLogin(login))
    const find = (id: string) => list.find((u) => u.id === id)
    const patch = (id: string, changes: Partial<User>) =>
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...changes } : u)))

    // valores como estão agora, para a auditoria
    const text = (v: string): AuditValue => ({ t: 'text', v })
    const cargo = (id: string): AuditValue => {
      const c = cargos.find((x) => x.id === id)
      return { t: 'cargo', name: c ? c.name : id, builtin: c?.builtin }
    }
    const snapshot = (u: Pick<User, 'name' | 'login' | 'role'>, side: 'before' | 'after'): AuditChange[] =>
      [
        { field: 'name', value: text(u.name) },
        { field: 'login', value: text(u.login) },
        { field: 'cargo', value: cargo(u.role) },
      ].map(({ field, value }) => ({ field: field as AuditChange['field'], [side]: value }))

    return {
      users: list,

      async create(input: UserInput, password: string): Promise<Result<User>> {
        if (loginTaken(input.login)) return { ok: false, error: 'loginTaken' }
        const user: User = {
          id: crypto.randomUUID(),
          name: input.name.trim(),
          login: input.login.trim(),
          role: input.role,
          active: true,
          recordCount: 0,
          createdAt: new Date().toISOString(),
        }
        setUsers((prev) => [...prev, user])
        sendPassword(user.id, password)
        record({ where: 'usuarios', action: 'userCreate', target: user.name, changes: snapshot(user, 'after') })
        return { ok: true, value: user }
      },

      update(id, input) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (loginTaken(input.login, id)) return { ok: false, error: 'loginTaken' }
        const next = { name: input.name.trim(), login: input.login.trim(), role: input.role }
        patch(id, next)
        const changes: AuditChange[] = []
        if (next.name !== current.name) changes.push({ field: 'name', before: text(current.name), after: text(next.name) })
        if (next.login !== current.login) changes.push({ field: 'login', before: text(current.login), after: text(next.login) })
        if (next.role !== current.role) changes.push({ field: 'cargo', before: cargo(current.role), after: cargo(next.role) })
        if (changes.length > 0) {
          const onlyCargo = changes.length === 1 && changes[0].field === 'cargo'
          record({ where: 'usuarios', action: onlyCargo ? 'userRole' : 'userUpdate', target: current.name, changes })
        }
        return { ok: true, value: undefined }
      },

      setActive(id, active) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (current.active === active) return { ok: true, value: undefined }
        patch(id, { active })
        record({
          where: 'usuarios',
          action: active ? 'userActivate' : 'userDeactivate',
          target: current.name,
          changes: [{ field: 'status', before: { t: 'active', v: current.active }, after: { t: 'active', v: active } }],
        })
        return { ok: true, value: undefined }
      },

      async resetPassword(id) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        const password = generatePassword()
        sendPassword(id, password)
        // a senha em si nunca vai para a auditoria
        record({
          where: 'usuarios',
          action: 'userResetPassword',
          target: current.name,
          changes: [{ field: 'password', before: { t: 'password', v: 'old' }, after: { t: 'password', v: 'new' } }],
        })
        return { ok: true, value: password }
      },

      // os lotes ficam num provedor de dentro: o LotesProvider soma os registros dele aqui
      recordsOf: (id) => find(id)?.recordCount ?? 0,

      remove(id) {
        const user = find(id)
        if (!user) return { ok: false, error: 'notFound' }
        if (user.recordCount > 0) return { ok: false, error: 'hasRecords' }
        setUsers((prev) => prev.filter((u) => u.id !== id))
        record({ where: 'usuarios', action: 'userDelete', target: user.name, changes: snapshot(user, 'before') })
        return { ok: true, value: undefined }
      },
    }
  }, [users, setUsers, record, cargos])

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
}
