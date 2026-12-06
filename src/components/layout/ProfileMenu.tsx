import { Languages, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useAuth } from '../../auth/context'
import { useCargos } from '../../data/cargos-context'
import { LANGUAGES, useI18n, type Language } from '../../i18n/context'
import { useMediaQuery, WIDE } from '../../lib/use-media-query'
import { useTheme, type ThemeChoice } from '../../theme/context'
import { Avatar } from '../ui/Avatar'
import { Flag } from '../ui/Flag'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSegmented,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '../ui/Menu'

/**
 * Menu do perfil (canto direito da barra superior).
 * Ordem fixa: quem está conectado → tema → idioma → sair (vermelho, separado).
 */
export function ProfileMenu() {
  const { user, signOut } = useAuth()
  const { labelOf } = useCargos()
  const { t, lang, setLang } = useI18n()
  const { theme, setTheme } = useTheme()
  const name = user?.name ?? ''
  // celular: não cabe submenu ao lado, então os idiomas aparecem direto no menu
  const wide = useMediaQuery(WIDE)

  const languageItems = (
    <MenuRadioGroup value={lang} onValueChange={(v) => setLang(v as Language)}>
      {LANGUAGES.map((l) => (
        <MenuRadioItem
          key={l}
          value={l}
          lang={l}
          icon={<Flag lang={l} className="h-4" />}
          onSelect={(e) => e.preventDefault()}
        >
          {t.languages[l]}
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  )

  return (
    <Menu>
      <MenuTrigger
        aria-label={t.profile.open}
        className="rounded-full transition-shadow hover:ring-4 hover:ring-neutral-soft data-[state=open]:ring-4 data-[state=open]:ring-primary-soft"
      >
        <Avatar login={name} />
      </MenuTrigger>

      <MenuContent className="w-72">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Avatar login={name} />
          <div className="min-w-0">
            <p className="text-xs text-subtle">{t.profile.signedInAs}</p>
            <p className="truncate font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-subtle">
              <span className="font-mono">{user?.login}</span> · {user ? labelOf(user.role) : ''}
            </p>
          </div>
        </div>

        <MenuSeparator />

        <MenuLabel>{t.profile.theme}</MenuLabel>
        <MenuSegmented<ThemeChoice>
          label={t.profile.theme}
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: t.profile.themeLight, icon: <Sun aria-hidden /> },
            { value: 'dark', label: t.profile.themeDark, icon: <Moon aria-hidden /> },
            { value: 'system', label: t.profile.themeSystem, icon: <Monitor aria-hidden /> },
          ]}
        />

        <div className="h-1.5" />

        {wide ? (
          <MenuSub>
            <MenuSubTrigger
              icon={<Languages aria-hidden />}
              value={
                <span className="flex items-center gap-1.5 text-xs text-subtle">
                  <Flag lang={lang} />
                  {t.languages[lang]}
                </span>
              }
            >
              {t.profile.language}
            </MenuSubTrigger>
            <MenuSubContent collisionPadding={8}>{languageItems}</MenuSubContent>
          </MenuSub>
        ) : (
          <>
            <MenuLabel>{t.profile.language}</MenuLabel>
            {languageItems}
          </>
        )}

        <MenuSeparator />

        <MenuItem tone="danger" icon={<LogOut aria-hidden />} onSelect={signOut}>
          {t.profile.logout}
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
