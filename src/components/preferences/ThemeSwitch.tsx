import { Monitor, Moon, Sun } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { useTheme, type ThemeChoice } from '../../theme/context'
import { SegmentedControl } from '../ui/SegmentedControl'

/** Seletor de tema fora do menu do perfil (ex.: tela de entrada). */
export function ThemeSwitch({ className }: { className?: string }) {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  return (
    <SegmentedControl<ThemeChoice>
      className={className}
      label={t.profile.theme}
      value={theme}
      onChange={setTheme}
      options={[
        { value: 'light', label: t.profile.themeLight, icon: <Sun aria-hidden /> },
        { value: 'dark', label: t.profile.themeDark, icon: <Moon aria-hidden /> },
        { value: 'system', label: t.profile.themeSystem, icon: <Monitor aria-hidden /> },
      ]}
    />
  )
}
