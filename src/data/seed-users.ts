import type { BuiltinCargo } from '../config/permissions'

/**
 * USUÁRIOS DE EXEMPLO. Quem os cria é o servidor, no primeiro uso com o banco vazio
 * (server/DwOps.Api/Seed.cs tem a mesma lista — mude as duas juntas). Todos começam com a
 * senha inicial abaixo (no servidor: "Seed:InitialPassword" do appsettings.json) — troque pela
 * tela Administração › Usuários › Redefinir senha.
 *
 * `recordCount` simula "registros salvos no sistema com o nome da pessoa":
 * quem tem registros não pode ser excluído, só desativado.
 */
export const SEED_PASSWORD = 'dwops@2026'

export interface SeedUser {
  name: string
  login: string
  role: BuiltinCargo
  active: boolean
  recordCount: number
}

export const SEED_USERS: SeedUser[] = [
  { name: 'Administrador', login: 'admin', role: 'admin', active: true, recordCount: 0 },
  { name: 'Maria Souza', login: 'maria.souza', role: 'tecnico', active: true, recordCount: 12 },
  { name: 'Carlos Lima', login: 'carlos.lima', role: 'tecnico', active: true, recordCount: 0 },
  { name: 'Ana Pereira', login: 'ana.pereira', role: 'leitura', active: false, recordCount: 0 },
]
