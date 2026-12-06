import { useMemo, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
import { AuthContext, type Session } from './context'

/**
 * PROTÓTIPO: ainda não existe servidor, então qualquer login e senha
 * preenchidos entram. Quando houver backend, signIn passa a validar lá.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = usePersistentState<Session | null>('dwops.session', null)

  const value = useMemo(
    () => ({
      session,
      signIn: (login: string) => setSession({ login: login.trim() }),
      signOut: () => setSession(null),
    }),
    [session, setSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
