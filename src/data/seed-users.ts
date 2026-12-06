import type { BuiltinCargo } from '../config/permissions'

/**
 * DADOS DE EXEMPLO DO PROTÓTIPO.
 * Ainda não existe servidor: os usuários ficam guardados no próprio navegador
 * (localStorage), e esta lista é usada só na primeira vez que o sistema abre
 * (ou depois de limpar os dados do navegador).
 *
 * Todos começam com a mesma senha inicial abaixo — troque pela tela
 * Administração › Usuários › Redefinir senha.
 *
 * `recordCount` simula "registros salvos no sistema com o nome da pessoa":
 * quem tem registros não pode ser excluído, só desativado. Quando os módulos
 * de operação existirem, esse número passa a vir deles.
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
