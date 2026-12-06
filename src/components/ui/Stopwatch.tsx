import { Timer } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useNow } from '../../lib/use-now'
import { Tooltip } from './Tooltip'

interface StopwatchProps {
  /** Início (ISO). */
  since: string
  /** Fim (ISO). Com fim = parado (tempo já registrado); sem = contando agora. */
  until?: string
  /** O que está sendo contado (ex.: "Tempo desta conferência"): dica ao passar o mouse e leitor de tela. */
  label: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Tempo em mm:ss; a partir de 1 hora, h:mm:ss. */
function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/**
 * Cronômetro: quanto tempo está levando (ex.: conferência de um equipamento).
 * Contando = azul claro (em andamento), atualiza a cada segundo; parado (tempo
 * já registrado) = cinza.
 */
export function Stopwatch({ since, until, label }: StopwatchProps) {
  const now = useNow(1000)
  const end = until ? new Date(until).getTime() : now
  const text = formatElapsed(end - new Date(since).getTime())
  return (
    <Tooltip content={label}>
      <span
        role="timer"
        aria-label={`${label}: ${text}`}
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums whitespace-nowrap',
          until ? 'bg-neutral-soft text-neutral-ink' : 'bg-info-soft text-info-ink',
        )}
      >
        <Timer className="size-4" aria-hidden />
        <span aria-hidden>{text}</span>
      </span>
    </Tooltip>
  )
}
