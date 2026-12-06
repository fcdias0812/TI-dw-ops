import { createContext, useContext } from 'react'

export interface User {
  id: string
  name: string
  login: string
  /** Id do cargo (Administração › Cargos). O nome "role" ficou dos antigos perfis fixos. */
  role: string
  active: boolean
  /** Registros salvos no sistema com o nome da pessoa (>0 = não pode excluir). */
  recordCount: number
  passwordHash: string
  salt: string
  createdAt: string
}

export interface UserInput {
  name: string
  login: string
  /** Id do cargo. */
  role: string
}

/** Códigos de erro (a tela traduz). */
export type UserError = 'loginTaken' | 'hasRecords' | 'self' | 'notFound'

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: UserError }

export interface UsersValue {
  users: User[]
  ready: boolean
  create: (input: UserInput, password: string) => Promise<Result<User>>
  update: (id: string, input: UserInput) => Result
  setActive: (id: string, active: boolean) => Result
  /** Registros salvos com o nome da pessoa (ex.: períodos como responsável de lote). >0 = não pode excluir. */
  recordsOf: (id: string) => number
  /** Gera uma senha nova e devolve o texto (mostrado uma única vez). */
  resetPassword: (id: string) => Promise<Result<string>>
  remove: (id: string) => Result
  /** Confere login e senha; devolve o usuário (ativo ou não) ou null. */
  verify: (login: string, password: string) => Promise<User | null>
}

export const UsersContext = createContext<UsersValue | null>(null)

export function useUsers() {
  const value = useContext(UsersContext)
  if (!value) throw new Error('useUsers precisa estar dentro de <UsersProvider>')
  return value
}

/** Login sem diferença de maiúsculas/minúsculas e sem espaços nas pontas. */
export function normalizeLogin(login: string) {
  return login.trim().toLowerCase()
}
