import { createContext, useContext } from 'react'
import type { User } from '../data/users-context'

export interface Session {
  userId: string
}

/** tooMany = muitas tentativas seguidas (espere um minuto); offline = servidor não respondeu. */
export type SignInResult = 'ok' | 'invalid' | 'inactive' | 'tooMany' | 'offline'

export interface AuthValue {
  /** Usuário conectado, depois que os dados chegaram do servidor (null = ainda não ou ninguém). */
  user: User | null
  /** Ainda perguntando ao servidor se há sessão aberta (ao abrir o sistema). */
  checking: boolean
  /** O servidor não respondeu ao abrir o sistema (segue tentando sozinho). */
  unreachable: boolean
  /** Há sessão aberta (os dados podem ainda estar chegando). */
  signedIn: boolean
  signIn: (login: string, password: string) => Promise<SignInResult>
  signOut: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return value
}
