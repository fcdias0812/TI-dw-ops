import { createContext, useContext } from 'react'
import type { User } from '../data/users-context'

export interface Session {
  userId: string
}

export type SignInResult = 'ok' | 'invalid' | 'inactive'

export interface AuthValue {
  /** Usuário conectado (null = tela de entrada). Sai sozinho se for desativado ou excluído. */
  user: User | null
  signIn: (login: string, password: string) => Promise<SignInResult>
  signOut: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return value
}
