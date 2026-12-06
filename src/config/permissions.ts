/**
 * Perfis de acesso do sistema.
 *   admin   → Administrador: tudo, inclusive a categoria Administração
 *   tecnico → Técnico: trabalha nos módulos de operação
 *   leitura → Leitura: só consulta
 * Nomes nas telas: t.roles.<perfil>.
 */
export type Role = 'admin' | 'tecnico' | 'leitura'

export const ROLES: Role[] = ['admin', 'tecnico', 'leitura']

/** true se o perfil pode acessar algo restrito a `allowed` (sem lista = todos). */
export function canAccess(role: Role | undefined, allowed?: Role[]) {
  if (!allowed) return true
  return role !== undefined && allowed.includes(role)
}
