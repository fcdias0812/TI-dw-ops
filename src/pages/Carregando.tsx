import { LoaderCircle } from 'lucide-react'
import { APP_NAME } from '../config/app'
import { Logo } from '../components/ui/Logo'
import { ConnectionNotice } from '../components/ui/ConnectionNotice'
import { useStoreStatus } from '../data/server-store'
import { useI18n } from '../i18n/context'

/** Depois de entrar, enquanto os dados chegam do servidor. */
export function Carregando() {
  const { t } = useI18n()
  const { offline } = useStoreStatus()
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <div className="flex flex-col items-center gap-3">
        <Logo variant="completo" className="h-16" />
        <p className="text-sm font-semibold tracking-wide text-muted">{APP_NAME}</p>
      </div>
      <p role="status" className="flex items-center gap-2 text-sm text-subtle">
        <LoaderCircle className="size-4.5 animate-spin text-info" aria-hidden />
        {t.connection.loading}
      </p>
      {offline && <ConnectionNotice kind="offline" className="w-full max-w-sm text-left" />}
    </main>
  )
}
