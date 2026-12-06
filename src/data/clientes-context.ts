import { createContext, useContext } from 'react'

/** Categorias que já vêm com o sistema (nome traduzido em t.clientCategories.<id>). */
export type BuiltinCategory = 'itad' | 'dmd' | 'destruicao'

/**
 * Categoria de cliente. São sempre as que vêm com o sistema (não se cadastra,
 * desativa nem exclui); em Cadastros › Categorias de clientes só muda o nome.
 */
export interface ClientCategory {
  id: string
  /** Nome digitado. null = categoria que veio com o sistema (nome traduzido). */
  name: string | null
  builtin?: BuiltinCategory
}

export interface Cliente {
  id: string
  name: string
  categoryId: string
  active: boolean
  createdAt: string
}

export type ClienteError = 'nameTaken' | 'notFound'

export type ClienteResult<T = void> = { ok: true; value: T } | { ok: false; error: ClienteError }

export interface ClientesValue {
  clientes: Cliente[]
  categories: ClientCategory[]
  /** Nome da categoria no idioma atual. */
  categoryLabel: (categoryId: string) => string
  create: (input: { name: string; categoryId: string }) => ClienteResult<Cliente>
  /** Editar = só o nome (a categoria muda direto na lista). */
  rename: (id: string, name: string) => ClienteResult
  setCategory: (id: string, categoryId: string) => ClienteResult
  setActive: (id: string, active: boolean) => ClienteResult
  remove: (id: string) => ClienteResult
  /** Novo nome da categoria (nome igual ao traduzido volta a ser traduzido). */
  renameCategory: (id: string, name: string) => ClienteResult
}

export const ClientesContext = createContext<ClientesValue | null>(null)

export function useClientes() {
  const value = useContext(ClientesContext)
  if (!value) throw new Error('useClientes precisa estar dentro de <ClientesProvider>')
  return value
}
