import { useI18n } from '../../i18n/context'
import { StatusBadge, type Tone } from './StatusBadge'

/** Cor do SLA: até 80% da meta = verde; até 100% = laranja; passou da meta = vermelho. */
function slaTone(percent: number): Tone {
  if (percent <= 80) return 'success'
  if (percent <= 100) return 'warning'
  return 'danger'
}

interface SlaBadgeProps {
  /** % da meta já usada; sem = sem meta. */
  percent?: number
  /** Etapa que congela o SLA (Aguardar Cliente): mostra "Congelado" em azul claro. */
  paused?: boolean
  /** Texto no lugar do % (ex.: "Sem meta", "Finalizado"). */
  emptyLabel?: string
}

/**
 * Selo do SLA: o % da meta de tempo já usado, com a cor pelo quanto falta.
 * Sem meta definida, selo cinza; congelado (esperando o cliente), azul claro.
 */
export function SlaBadge({ percent, paused, emptyLabel }: SlaBadgeProps) {
  const { t, formatNumber } = useI18n()
  const label = percent === undefined ? undefined : `${formatNumber(Math.round(percent))}%`
  if (paused) return <StatusBadge tone="info" label={label ? `${label} · ${t.sla.paused}` : t.sla.paused} />
  if (label === undefined) return <StatusBadge tone="neutral" label={emptyLabel ?? t.sla.noTarget} />
  return <StatusBadge tone={slaTone(percent!)} label={label} />
}
