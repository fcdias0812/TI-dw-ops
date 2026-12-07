import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/context'
import { AppShell } from './components/layout/AppShell'
import { TooltipProvider } from './components/ui/Tooltip'
import { AuditProvider } from './data/AuditProvider'
import { CargosProvider } from './data/CargosProvider'
import { ClientesProvider } from './data/ClientesProvider'
import { DevicesProvider } from './data/DevicesProvider'
import { EstoqueProvider } from './data/EstoqueProvider'
import { SlaProvider } from './data/SlaProvider'
import { LotesProvider } from './data/LotesProvider'
import { UsersProvider } from './data/UsersProvider'
import { I18nProvider } from './i18n/I18nProvider'
import { Carregando } from './pages/Carregando'
import { Login } from './pages/Login'
import { ThemeProvider } from './theme/ThemeProvider'

function Screens() {
  const { user, checking, signedIn } = useAuth()
  // abrindo: pergunta ao servidor se ainda há sessão
  if (checking) return null
  if (!signedIn) return <Login />
  // conectado, esperando os dados chegarem
  return user ? <AppShell /> : <Carregando />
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
                      <EstoqueProvider>
                        <AuthProvider>
                          <TooltipProvider>
                            <Screens />
                          </TooltipProvider>
                        </AuthProvider>
                      </EstoqueProvider>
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
