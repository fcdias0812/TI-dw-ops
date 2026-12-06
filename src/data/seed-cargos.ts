import type { PageId } from '../config/navigation'
import type { Access, BuiltinCargo } from '../config/permissions'

/**
 * DADOS DE EXEMPLO DO PROTÓTIPO: cargos que existem na primeira vez que o
 * sistema abre. Os ids são os mesmos dos antigos perfis fixos, então os
 * usuários já salvos no navegador continuam com o cargo certo.
 * Módulo que não aparece na lista = Sem acesso.
 */
export const SEED_CARGOS: { id: BuiltinCargo; permissions: Partial<Record<PageId, Access>> }[] = [
  { id: 'admin', permissions: { lotes: 'edit', clientes: 'edit', categoriasClientes: 'edit', dispositivos: 'edit', sla: 'edit', usuarios: 'edit', cargos: 'edit', auditoria: 'view', guiaVisual: 'view' } },
  { id: 'tecnico', permissions: { guiaVisual: 'view' } },
  { id: 'leitura', permissions: { guiaVisual: 'view' } },
]
