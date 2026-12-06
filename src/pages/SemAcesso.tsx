import { Lock } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { useI18n } from '../i18n/context'

/** Mostrada quando o perfil não pode abrir a tela. */
export function SemAcesso() {
  const { t } = useI18n()
  return (
    <Card className="mx-auto mt-6 max-w-md px-8 py-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-subtle">
        <Lock className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-ink">{t.users.noAccessTitle}</h2>
      <p className="mt-2 text-sm text-muted">{t.users.noAccessText}</p>
    </Card>
  )
}
