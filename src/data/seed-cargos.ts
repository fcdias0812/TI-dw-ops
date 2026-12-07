import type { PageId } from '../config/navigation'
import type { Access, BuiltinCargo } from '../config/permissions'

/**
 * Cargos que vêm com o sistema: vão para o servidor no primeiro uso. Os ids são os mesmos dos
 * antigos perfis fixos (o servidor usa "admin" para saber quem é o Administrador).
 * Módulo que não aparece na lista = Sem acesso.
 */
export const SEED_CARGOS: { id: BuiltinCargo; permissions: Partial<Record<PageId, Access>> }[] = [
  { id: 'admin', permissions: { lotes: 'edit', estoque: 'edit', clientes: 'edit', categoriasClientes: 'edit', dispositivos: 'edit', sla: 'edit', usuarios: 'edit', cargos: 'edit', auditoria: 'view', guiaVisual: 'view' } },
  { id: 'tecnico', permissions: { guiaVisual: 'view' } },
  { id: 'leitura', permissions: { guiaVisual: 'view' } },
]
