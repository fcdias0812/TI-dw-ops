import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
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
        return { ok: true, value: user }
      },

      update(id, input) {
        if (!find(id)) return { ok: false, error: 'notFound' }
        if (loginTaken(input.login, id)) return { ok: false, error: 'loginTaken' }
        patch(id, { name: input.name.trim(), login: input.login.trim(), role: input.role })
        return { ok: true, value: undefined }
      },

      setActive(id, active) {
        if (!find(id)) return { ok: false, error: 'notFound' }
        patch(id, { active })
        return { ok: true, value: undefined }
      },

      async resetPassword(id) {
        if (!find(id)) return { ok: false, error: 'notFound' }
        const password = generatePassword()
        const salt = newSalt()
        patch(id, { salt, passwordHash: await hashPassword(password, salt) })
        return { ok: true, value: password }
      },

      remove(id) {
        const user = find(id)
        if (!user) return { ok: false, error: 'notFound' }
        if (user.recordCount > 0) return { ok: false, error: 'hasRecords' }
        setUsers((prev) => (prev ?? []).filter((u) => u.id !== id))
        return { ok: true, value: undefined }
      },

      async verify(login, password) {
        const user = list.find((u) => normalizeLogin(u.login) === normalizeLogin(login))
        if (!user) return null
        return (await hashPassword(password, user.salt)) === user.passwordHash ? user : null
      },
    }
  }, [users, setUsers])

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
}
