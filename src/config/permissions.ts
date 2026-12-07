/**
 * PERMISSÕES — o que cada CARGO pode fazer em cada módulo.
 * Os cargos são cadastrados em Administração › Cargos (dados em src/data/).
 *
 *   none → Sem acesso: o módulo nem aparece no menu
 *   view → Ver: abre a tela, mas não cadastra nem altera nada
 *   edit → Editar: vê e altera (editar já inclui ver)
 *
 * Nomes nas telas: t.access.<nível>.
 */
export type Access = 'none' | 'view' | 'edit'

export const ACCESS_LEVELS: Access[] = ['none', 'view', 'edit']

/** Cargos que já vêm com o sistema (nome traduzido em t.roles.<id>). */
export type BuiltinCargo = 'admin' | 'tecnico' | 'leitura'

export const BUILTIN_CARGOS: BuiltinCargo[] = ['admin', 'tecnico', 'leitura']

/**
 * O cargo Administrador tem sempre acesso total e as permissões dele não
 * mudam: assim o sistema nunca fica sem alguém que consiga administrá-lo.
 */
export const ADMIN_CARGO: BuiltinCargo = 'admin'

/**
 * PERMISSÕES ESPECIAIS — o que o cargo pode fazer além de ver/editar os módulos.
 * Ficam em Administração › Cargos, embaixo dos módulos; o Administrador tem todas, sempre.
 *   stageControl    → mudar a etapa do lote: avançar, voltar e finalizar
 *   teamPerformance → ver o desempenho de todos no Início (sem ela, cada um vê só o seu)
 *   stockExit       → dar saída de itens do Estoque (vendido, reciclagem, re-uso, destruição, outros)
 * Nomes nas telas: t.cargos.actions.<id>.
 */
export const CARGO_ACTIONS = ['stageControl', 'teamPerformance', 'stockExit'] as const
export type CargoAction = (typeof CARGO_ACTIONS)[number]

export const canView = (access: Access) => access !== 'none'
export const canEdit = (access: Access) => access === 'edit'
