import { History, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from 'lucide-react'
import { forwardRef, type ComponentProps } from 'react'
import { useAuth } from '../../auth/context'
import { APP_NAME } from '../../config/app'
import { NAVIGATION, type PageId } from '../../config/navigation'
import { canView } from '../../config/permissions'
import { useCargos } from '../../data/cargos-context'
import { APP_VERSION } from '../../config/versions'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Dialog, DialogContent, DialogTrigger } from '../ui/Dialog'
import { Logo } from '../ui/Logo'
import { Tooltip } from '../ui/Tooltip'
import { VersionHistory } from './VersionHistory'

interface SidebarProps {
  current: PageId
  onNavigate: (id: PageId) => void
  /** Celular: menu aberto por cima da tela. */
  mobileOpen: boolean
  onCloseMobile: () => void
  /** Computador: menu recolhido (só símbolo e ícones). */
  collapsed: boolean
  onToggleCollapsed: () => void
}

interface SidebarButtonProps extends ComponentProps<'button'> {
  icon: LucideIcon
  label: string
  collapsed: boolean
  active?: boolean
}

/** Item do menu lateral: ícone + texto (recolhido: só ícone, texto vira dica). */
const SidebarButton = forwardRef<HTMLButtonElement, SidebarButtonProps>(function SidebarButton(
  { icon: Icon, label, collapsed, active = false, className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        'relative flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
        collapsed && 'justify-center px-0',
        active
          ? 'bg-sidebar-active text-sidebar-ink'
          : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-ink',
        className,
      )}
      {...props}
    >
      {active && (
        <span
          className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-accent"
          aria-hidden
        />
      )}
      <Icon className="size-5 shrink-0" aria-hidden />
      <span className={cn('truncate', collapsed && 'sr-only')}>{label}</span>
    </button>
  )
})

export function Sidebar({ current, onNavigate, mobileOpen, onCloseMobile, collapsed, onToggleCollapsed }: SidebarProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { accessOf } = useCargos()
  // só os módulos que o cargo pode ver; categoria vazia some
  const categories = NAVIGATION.map((c) => ({
    ...c,
    items: c.items.filter((i) => canView(accessOf(user?.role, i.id))),
  })).filter((c) => c.items.length > 0)
  const versionLabel = `${t.versions.label} ${APP_VERSION}`

  return (
    <>
      {/* fundo escurecido no celular */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onCloseMobile}
        aria-hidden
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col bg-sidebar text-sidebar-ink lg:w-64',
          'transition-[width,transform] duration-200 ease-out',
          'lg:static lg:translate-x-0',
          collapsed && 'lg:w-[72px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* topo: símbolo + nome */}
        <div
          className={cn(
            'flex h-16 items-center justify-between gap-3 border-b border-sidebar-border px-4',
            collapsed && 'justify-center px-0',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo variant="simbolo" className="size-10 shrink-0" />
            <div className={cn('min-w-0 leading-tight', collapsed && 'hidden')}>
              <p className="truncate text-sm font-bold">{APP_NAME}</p>
              <p className="truncate text-xs text-sidebar-muted">{t.app.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-ink lg:hidden"
            aria-label={t.nav.closeMenu}
          >
            <X className="size-5" />
          </button>
        </div>

        {/* módulos */}
        <nav className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-4" aria-label={t.nav.mainMenu}>
          {categories.map((category, index) => (
            <div key={category.id ?? index} className={cn(index > 0 && 'mt-6')}>
              {/* mesma altura aberto (nome) e recolhido (linha): os ícones não saem do lugar */}
              {category.id && (
                <div className={cn('mb-1 flex h-5 items-center', collapsed ? 'px-2' : 'px-3')}>
                  {collapsed ? (
                    <hr className="w-full border-sidebar-border" />
                  ) : (
                    <p className="truncate text-xs font-semibold tracking-wide text-sidebar-muted uppercase">
                      {t.nav.categories[category.id]}
                    </p>
                  )}
                </div>
              )}
              <ul className="flex flex-col gap-1">
                {category.items.map((item) => {
                  const label = t.pages[item.id].title
                  const active = item.id === current
                  return (
                    <li key={item.id}>
                      <Tooltip content={label} side="right" enabled={collapsed}>
                        <SidebarButton
                          icon={item.icon}
                          label={label}
                          collapsed={collapsed}
                          active={active}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => onNavigate(item.id)}
                        />
                      </Tooltip>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* rodapé, separado dos módulos: versão (abre o histórico) e recolher */}
        <div className="flex flex-col gap-1 border-t border-sidebar-border p-3">
          <Dialog>
            <Tooltip content={versionLabel} side="right" enabled={collapsed}>
              <DialogTrigger asChild>
                <SidebarButton
                  icon={History}
                  label={versionLabel}
                  collapsed={collapsed}
                  aria-label={`${versionLabel} — ${t.versions.open}`}
                />
              </DialogTrigger>
            </Tooltip>
            <DialogContent title={t.versions.title} description={t.versions.description} closeLabel={t.versions.close}>
              <VersionHistory />
            </DialogContent>
          </Dialog>

          <Tooltip content={t.nav.expand} side="right" enabled={collapsed}>
            <SidebarButton
              icon={collapsed ? PanelLeftOpen : PanelLeftClose}
              label={collapsed ? t.nav.expand : t.nav.collapse}
              collapsed={collapsed}
              aria-expanded={!collapsed}
              onClick={onToggleCollapsed}
              className="hidden lg:flex"
            />
          </Tooltip>
        </div>
      </aside>
    </>
  )
}
