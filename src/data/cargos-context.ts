import { createContext, useContext } from 'react'
import type { PageId } from '../config/navigation'
import type { Access, BuiltinCargo } from '../config/permissions'

export interface Cargo {
  id: string
  /** Nome digitado. null = cargo que veio com o sistema e nunca foi renomeado (nome traduzido). */
  name: string | null
  builtin?: BuiltinCargo
  /** Nível de acesso por módulo; módulo ausente = Sem acesso. */
  permissions: Partial<Record<PageId, Access>>
  createdAt: string
}

export interface CargoInput {
  name: string
  permissions: Partial<Record<PageId, Access>>
}

/** Códigos de erro (a tela traduz). */
export type CargoError = 'nameTaken' | 'notFound'

export type CargoResult<T = void> = { ok: true; value: T } | { ok: false; error: CargoError }

export interface CargosValue {
  cargos: Cargo[]
  /** Nome para mostrar na tela, no idioma atual. */
  labelOf: (cargoId: string) => string
  /** Nível de acesso do cargo no módulo (Administrador = sempre Editar; módulo público = Ver). */
  accessOf: (cargoId: string | undefined, page: PageId) => Access
  create: (input: CargoInput) => CargoResult<Cargo>
  update: (id: string, input: CargoInput) => CargoResult
}

export const CargosContext = createContext<CargosValue | null>(null)

export function useCargos() {
  const value = useContext(CargosContext)
  if (!value) throw new Error('useCargos precisa estar dentro de <CargosProvider>')
  return value
}
