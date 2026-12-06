import { House, Palette, type LucideIcon } from 'lucide-react'
import type { Dictionary } from '../i18n/locales/pt-BR'

/**
 * Menu do sistema. Cada funcionalidade nova entra aqui como um item,
 * com título e descrição em i18n/locales (chave "pages.<id>").
 * A seção "Sistema" guarda o que é de apoio (Guia visual).
 */
export type PageId = keyof Dictionary['pages']

export interface NavItem {
  id: PageId
  icon: LucideIcon
}

export interface NavSection {
  /** Chave do título da seção em t.nav (sem título = seção principal). */
  titleKey?: 'systemSection'
  items: NavItem[]
}

export const NAVIGATION: NavSection[] = [
  {
    items: [{ id: 'inicio', icon: House }],
  },
  {
    titleKey: 'systemSection',
    items: [{ id: 'guiaVisual', icon: Palette }],
  },
]
