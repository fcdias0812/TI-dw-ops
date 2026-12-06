import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/context'
import { AppShell } from './components/layout/AppShell'
import { TooltipProvider } from './components/ui/Tooltip'
import { I18nProvider } from './i18n/I18nProvider'
import { Login } from './pages/Login'
import { ThemeProvider } from './theme/ThemeProvider'

function Screens() {
  const { session } = useAuth()
  return session ? <AppShell /> : <Login />
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <TooltipProvider>
            <Screens />
          </TooltipProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
