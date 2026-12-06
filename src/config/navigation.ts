import { House, Palette, Users, type LucideIcon } from 'lucide-react'
import type { Dictionary } from '../i18n/locales/pt-BR'
import type { Role } from './permissions'

/**
 * Menu do sistema, separado por CATEGORIAS.
 * Todo módulo novo entra numa categoria (nova ou existente), com título e
 * descrição em i18n/locales (chave "pages.<id>") e o nome da categoria em
 * "nav.categories.<categoria>".
 * `roles` limita quem vê o item; categoria sem nenhum item visível some do menu.
 */
export type PageId = keyof Dictionary['pages']
export type CategoryId = keyof Dictionary['nav']['categories']

export interface NavItem {
  id: PageId
  icon: LucideIcon
  roles?: Role[]
}

export interface NavCategory {
  /** Sem categoria = topo do menu (Início). */
  id?: CategoryId
  items: NavItem[]
}

export const NAVIGATION: NavCategory[] = [
  {
    items: [{ id: 'inicio', icon: House }],
  },
  {
    id: 'administracao',
    items: [{ id: 'usuarios', icon: Users, roles: ['admin'] }],
  },
  {
    id: 'sistema',
    items: [{ id: 'guiaVisual', icon: Palette }],
  },
]

/** Perfis que podem abrir a tela (sem lista = todos). */
export function pageRoles(id: PageId): Role[] | undefined {
  for (const category of NAVIGATION) {
    const item = category.items.find((i) => i.id === id)
    if (item) return item.roles
  }
  return undefined
}
