import { Lock } from 'lucide-react'

interface LockedSectionProps {
  /** O que fica liberado depois (ex.: "Importar validação"). */
  title: string
  /** O que falta para liberar. */
  message: string
}

/**
 * Parte da tela que ainda não pode ser usada: cadeado, cinza (inativo) e o que
 * falta para liberar. Some e dá lugar ao conteúdo quando a condição é cumprida.
 */
export function LockedSection({ title, message }: LockedSectionProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border-2 border-dashed border-border bg-canvas px-4 py-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-neutral-ink">
        <Lock className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted">{title}</p>
        <p className="text-sm text-subtle">{message}</p>
      </div>
    </div>
  )
}
