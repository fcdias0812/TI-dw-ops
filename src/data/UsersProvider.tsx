import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { useCargos } from './cargos-context'
import { generatePassword, hashPassword, newSalt } from './password'
import { SEED_PASSWORD, SEED_USERS } from './seed-users'
import { normalizeLogin, UsersContext, type Result, type User, type UserInput, type UsersValue } from './users-context'

/**
 * PROTÓTIPO: usuários guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda — as telas continuam iguais.
 */
export function UsersProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = usePersistentState<User[] | null>('dwops.users', null)
  const seeding = useRef(false)
  const { record } = useAudit()
  const { cargos } = useCargos()

  // Primeira vez: cria os usuários de exemplo (senha em hash).
  useEffect(() => {
    if (users !== null || seeding.current) return
    seeding.current = true
    void Promise.all(
      SEED_USERS.map(async (s) => {
        const salt = newSalt()
        return {
          id: crypto.randomUUID(),
          ...s,
          salt,
          passwordHash: await hashPassword(SEED_PASSWORD, salt),
          createdAt: new Date().toISOString(),
        } satisfies User
      }),
    ).then(setUsers)
  }, [users, setUsers])

  const value = useMemo<UsersValue>(() => {
    const list = users ?? []
    const loginTaken = (login: string, exceptId?: string) =>
      list.some((u) => u.id !== exceptId && normalizeLogin(u.login) === normalizeLogin(login))
    const find = (id: string) => list.find((u) => u.id === id)
    const patch = (id: string, changes: Partial<User>) =>
      setUsers((prev) => (prev ?? []).map((u) => (u.id === id ? { ...u, ...changes } : u)))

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
      ready: users !== null,

      async create(input: UserInput, password: string): Promise<Result<User>> {
        if (loginTaken(input.login)) return { ok: false, error: 'loginTaken' }
        const salt = newSalt()
        const user: User = {
          id: crypto.randomUUID(),
          name: input.name.trim(),
          login: input.login.trim(),
          role: input.role,
          active: true,
          recordCount: 0,
          salt,
          passwordHash: await hashPassword(password, salt),
          createdAt: new Date().toISOString(),
        }
        setUsers((prev) => [...(prev ?? []), user])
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
        const salt = newSalt()
        patch(id, { salt, passwordHash: await hashPassword(password, salt) })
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
        setUsers((prev) => (prev ?? []).filter((u) => u.id !== id))
        record({ where: 'usuarios', action: 'userDelete', target: user.name, changes: snapshot(user, 'before') })
        return { ok: true, value: undefined }
      },

      async verify(login, password) {
        const user = list.find((u) => normalizeLogin(u.login) === normalizeLogin(login))
        if (!user) return null
        return (await hashPassword(password, user.salt)) === user.passwordHash ? user : null
      },
    }
  }, [users, setUsers, record, cargos])

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
}
