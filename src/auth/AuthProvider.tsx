import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError } from '../data/api'
import { store, useStorePhase } from '../data/server-store'
import { useUsers } from '../data/users-context'
import { AuthContext, type AuthValue, type Session } from './context'

/**
 * Entrada no sistema: o servidor confere login e senha e guarda a sessão num cookie que o
 * JavaScript não lê. Ao abrir, pergunta ao servidor se ainda há sessão. Usuário desativado não
 * entra; se for desativado ou excluído enquanto conectado, o servidor recusa e volta para a
 * tela de entrada. Entrar e sair vão para a auditoria pelo próprio servidor.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { users } = useUsers()
  /** undefined = ainda perguntando ao servidor; null = ninguém conectado. */
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  /** O servidor não respondeu ao abrir (a tela de entrada avisa; segue tentando). */
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    store.onSignedOut = () => setSession(null)
    let alive = true
    const check = async () => {
      try {
        const me = await api<Session>('GET', '/api/auth/me')
        if (!alive) return
        setUnreachable(false)
        setSession(me)
        void store.start()
      } catch (e) {
        if (!alive) return
        if (e instanceof ApiError && e.status === 401) {
          setUnreachable(false)
          setSession(null)
          return
        }
        // servidor fora do ar: mostra a entrada com o aviso e tenta de novo em instantes
        setUnreachable(true)
        setSession((s) => (s === undefined ? null : s))
        window.setTimeout(() => void check(), 3000)
      }
    }
    void check()
    return () => {
      alive = false
    }
  }, [])

  const found = session ? users.find((u) => u.id === session.userId) : undefined
  const user = found && found.active ? found : null

  const signOut = useCallback(() => {
    store.stop()
    setSession(null)
    void api('POST', '/api/auth/logout').catch(() => {})
  }, [])

  // os dados chegaram e a pessoa não está mais na lista (ou foi desativada): sai
  const loaded = useStorePhase() === 'ready'
  const gone = !!session && loaded && !user
  useEffect(() => {
    if (!gone) return
    void api('POST', '/api/auth/logout')
      .catch(() => {})
      .finally(() => {
        store.stop()
        setSession(null)
      })
  }, [gone])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      checking: session === undefined,
      unreachable,
      signedIn: !!session && !gone,
      async signIn(login, password) {
        try {
          const res = await api<Session>('POST', '/api/auth/login', { login, password })
          setUnreachable(false)
          setSession(res)
          void store.start()
          return 'ok'
        } catch (e) {
          if (!(e instanceof ApiError)) return 'offline'
          if (e.status === 401) return 'invalid'
          if (e.status === 403) return 'inactive'
          if (e.status === 429) return 'tooMany'
          return 'offline'
        }
      },
      signOut,
    }),
    [user, session, gone, unreachable, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
