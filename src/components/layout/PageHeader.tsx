import { Menu } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { ProfileMenu } from './ProfileMenu'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
  onOpenMenu: () => void
}

/** Barra superior de toda tela: título, descrição curta, ações e o menu do perfil à direita. */
export function PageHeader({ title, description, actions, onOpenMenu }: PageHeaderProps) {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
      <div className="flex min-h-16 items-center gap-3 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-md p-1.5 text-subtle hover:bg-neutral-soft lg:hidden"
          aria-label={t.nav.openMenu}
        >
          <Menu className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold text-ink">{title}</h1>
          {description && <p className="truncate text-sm text-subtle">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
        <ProfileMenu />
      </div>
    </header>
  )
}
