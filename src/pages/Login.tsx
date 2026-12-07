import { LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth, type SignInResult } from '../auth/context'
import { LanguageSelect } from '../components/preferences/LanguageSelect'
import { ThemeSwitch } from '../components/preferences/ThemeSwitch'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field } from '../components/ui/Field'
import { Logo } from '../components/ui/Logo'
import { APP_NAME } from '../config/app'
import { useI18n } from '../i18n/context'

/** Tela de entrada: logo completo, campos Login (texto livre, não e-mail) e Senha. */
export function Login() {
  const { signIn, unreachable } = useAuth()
  const { t } = useI18n()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<SignInResult | null>(null)
  const [busy, setBusy] = useState(false)

  const loginError = submitted && !login.trim() ? t.login.loginRequired : undefined
  const passwordError = submitted && !password ? t.login.passwordRequired : undefined

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setResult(null)
    if (!login.trim() || !password) return
    setBusy(true)
    setResult(await signIn(login, password))
    setBusy(false)
  }

  return (
    <main className="flex min-h-full flex-col px-4 py-4">
      {/* tema e idioma: canto superior direito */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <ThemeSwitch />
        <LanguageSelect />
      </div>

      <div className="mx-auto my-auto w-full max-w-sm py-10">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo variant="completo" className="h-16" />
          <p className="text-sm font-semibold tracking-wide text-muted">{APP_NAME}</p>
        </div>

        <Card className="p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-ink">{t.login.title}</h1>
          <p className="mt-1 text-sm text-subtle">{t.login.subtitle}</p>

          {result === 'invalid' && (
            <Alert tone="danger" className="mt-5">
              {t.login.invalid}
            </Alert>
          )}
          {result === 'inactive' && (
            <Alert tone="warning" className="mt-5">
              {t.login.inactive}
            </Alert>
          )}
          {result === 'tooMany' && (
            <Alert tone="warning" className="mt-5">
              {t.login.tooMany}
            </Alert>
          )}
          {(result === 'offline' || (unreachable && result === null)) && (
            <Alert tone="danger" className="mt-5">
              {t.login.offline}
            </Alert>
          )}

          <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <Field
              label={t.login.login}
              type="text"
              name="login"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={t.login.loginPlaceholder}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              error={loginError}
              required
              autoFocus
            />
            <Field
              label={t.login.password}
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder={t.login.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError}
              required
            />
            <Button type="submit" disabled={busy} className="mt-2 w-full" icon={<LogIn className="size-4" aria-hidden />}>
              {t.login.submit}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  )
}
