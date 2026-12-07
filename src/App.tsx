import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/context'
import { AppShell } from './components/layout/AppShell'
import { TooltipProvider } from './components/ui/Tooltip'
import { AuditProvider } from './data/AuditProvider'
import { CargosProvider } from './data/CargosProvider'
import { ClientesProvider } from './data/ClientesProvider'
import { DevicesProvider } from './data/DevicesProvider'
import { SlaProvider } from './data/SlaProvider'
import { LotesProvider } from './data/LotesProvider'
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
        <AuditProvider>
          <CargosProvider>
            {/* dispositivos antes dos clientes: a planilha do Estoque usa as categorias de dispositivo */}
            <DevicesProvider>
              <ClientesProvider>
                <UsersProvider>
                  <SlaProvider>
                    <LotesProvider>
                      <AuthProvider>
                        <TooltipProvider>
                          <Screens />
                        </TooltipProvider>
                      </AuthProvider>
                    </LotesProvider>
                  </SlaProvider>
                </UsersProvider>
              </ClientesProvider>
            </DevicesProvider>
          </CargosProvider>
        </AuditProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
