import { useMemo, type ReactNode } from 'react'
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

  const value = useMemo<AuthValue>(() => {
    const found = session?.userId ? users.find((u) => u.id === session.userId) : undefined
    return {
      user: found && found.active ? found : null,
      async signIn(login, password) {
        const user = await verify(login, password)
        if (!user) return 'invalid'
        if (!user.active) return 'inactive'
        setSession({ userId: user.id })
        return 'ok'
      },
      signOut: () => setSession(null),
    }
  }, [session, users, verify, setSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
