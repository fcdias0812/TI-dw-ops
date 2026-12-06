import { useEffect, useMemo, type ReactNode } from 'react'
import { useAudit } from '../data/audit-context'
import { useUsers } from '../data/users-context'
import { usePersistentState } from '../lib/use-persistent-state'
import { AuthContext, type AuthValue, type Session } from './context'

/**
 * Entrada no sistema conferindo login e senha na lista de usuários
 * (Administração › Usuários). Usuário desativado não entra; se for
 * desativado ou excluído enquanto conectado, volta para a tela de entrada.
 * PROTÓTIPO: a conferência acontece no navegador; com servidor, passa para lá.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { users, verify } = useUsers()
  const [session, setSession] = usePersistentState<Session | null>('dwops.session', null)
  const { record, setActor } = useAudit()

  const found = session?.userId ? users.find((u) => u.id === session.userId) : undefined
  const user = found && found.active ? found : null

  // a auditoria precisa saber quem está fazendo cada ação
  useEffect(() => {
    setActor(user ? { id: user.id, name: user.name, login: user.login } : null)
  }, [user, setActor])

  const value = useMemo<AuthValue>(() => {
    return {
      user,
      async signIn(login, password) {
        const user = await verify(login, password)
        if (!user) return 'invalid'
        if (!user.active) return 'inactive'
        setSession({ userId: user.id })
        record({ where: 'sessao', action: 'login', changes: [] }, { id: user.id, name: user.name, login: user.login })
        return 'ok'
      },
      signOut() {
        if (user) record({ where: 'sessao', action: 'logout', changes: [] })
        setSession(null)
      },
    }
  }, [user, verify, setSession, record])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
