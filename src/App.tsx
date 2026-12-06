import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/context'
import { AppShell } from './components/layout/AppShell'
import { TooltipProvider } from './components/ui/Tooltip'
import { CargosProvider } from './data/CargosProvider'
import { UsersProvider } from './data/UsersProvider'
import { useUsers } from './data/users-context'
import { I18nProvider } from './i18n/I18nProvider'
import { Login } from './pages/Login'
import { ThemeProvider } from './theme/ThemeProvider'

function Screens() {
  const { ready } = useUsers()
  const { user } = useAuth()
  if (!ready) return null
  return user ? <AppShell /> : <Login />
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <CargosProvider>
          <UsersProvider>
            <AuthProvider>
              <TooltipProvider>
                <Screens />
              </TooltipProvider>
            </AuthProvider>
          </UsersProvider>
        </CargosProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
