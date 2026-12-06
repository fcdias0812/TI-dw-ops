import { createContext, useContext } from 'react'

export interface Session {
  login: string
}

export interface AuthValue {
  session: Session | null
  signIn: (login: string, password: string) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return value
}
