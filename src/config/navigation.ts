import { BadgeCheck, Boxes, Building2, House, MonitorSmartphone, Palette, ScrollText, Tags, Timer, type LucideIcon, Users, Warehouse } from 'lucide-react'
import type { Dictionary } from '../i18n/locales/pt-BR'

/**
 * Menu do sistema, separado por CATEGORIAS.
 * Todo módulo novo entra numa categoria (nova ou existente), com título e
 * descrição em i18n/locales (chave "pages.<id>") e o nome da categoria em
 * "nav.categories.<categoria>".
 *
 * `permission` diz como o módulo aparece em Administração › Cargos:
 *   public → todo mundo vê; não entra na lista de permissões (ex.: Início)
 *   view   → módulo só de consulta: Sem acesso / Ver
 *   edit   → Sem acesso / Ver / Editar
 * Categoria sem nenhum item visível para o cargo some do menu.
 */
export type PageId = keyof Dictionary['pages']
export type CategoryId = keyof Dictionary['nav']['categories']
export type ModulePermission = 'public' | 'view' | 'edit'

export interface NavItem {
  id: PageId
  icon: LucideIcon
  permission: ModulePermission
}

export interface NavCategory {
  /** Sem categoria = topo do menu (Início). */
  id?: CategoryId
  items: NavItem[]
}

export const NAVIGATION: NavCategory[] = [
  {
    items: [{ id: 'inicio', icon: House, permission: 'public' }],
  },
  {
    id: 'operacao',
    items: [
      { id: 'lotes', icon: Boxes, permission: 'edit' },
      { id: 'estoque', icon: Warehouse, permission: 'edit' },
    ],
  },
  {
    id: 'cadastros',
    items: [
      { id: 'clientes', icon: Building2, permission: 'edit' },
      { id: 'categoriasClientes', icon: Tags, permission: 'edit' },
      { id: 'dispositivos', icon: MonitorSmartphone, permission: 'edit' },
      { id: 'sla', icon: Timer, permission: 'edit' },
    ],
  },
  {
    id: 'administracao',
    items: [
      { id: 'usuarios', icon: Users, permission: 'edit' },
      { id: 'cargos', icon: BadgeCheck, permission: 'edit' },
      { id: 'auditoria', icon: ScrollText, permission: 'view' },
    ],
  },
  {
    id: 'sistema',
    items: [{ id: 'guiaVisual', icon: Palette, permission: 'view' }],
  },
]

/** Todos os itens do menu, na ordem em que aparecem. */
export const NAV_ITEMS: NavItem[] = NAVIGATION.flatMap((c) => c.items)

/** Módulos que entram na lista de permissões dos cargos (todos menos os públicos). */
export const PERMISSION_MODULES: NavItem[] = NAV_ITEMS.filter((i) => i.permission !== 'public')

export function navItem(id: PageId): NavItem | undefined {
  return NAV_ITEMS.find((i) => i.id === id)
}
