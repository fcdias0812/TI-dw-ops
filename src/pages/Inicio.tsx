import { Layers, Palette } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { PageId } from '../config/navigation'
import { useI18n } from '../i18n/context'

interface InicioProps {
  onNavigate: (id: PageId) => void
}

/** Tela inicial. Ganha conteúdo conforme as funcionalidades forem definidas. */
export function Inicio({ onNavigate }: InicioProps) {
  const { t } = useI18n()
  return (
    <Card className="mx-auto mt-6 max-w-xl px-8 py-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
        <Layers className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-ink">{t.inicio.emptyTitle}</h2>
      <p className="mt-2 text-sm text-muted">{t.inicio.emptyText}</p>
      <Button
        className="mt-6"
        variant="secondary"
        icon={<Palette className="size-4" aria-hidden />}
        onClick={() => onNavigate('guiaVisual')}
      >
        {t.inicio.openGuide}
      </Button>
    </Card>
  )
}
