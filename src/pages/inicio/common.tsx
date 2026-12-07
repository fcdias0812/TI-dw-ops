import type { ReactNode } from 'react'
import { DateRangeFilter, FilterBar } from '../../components/ui/Filters'
import { RowLink } from '../../components/ui/Table'
import type { Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { useDashboard } from './dashboard'

/** Código do lote: link para a página dele, quando o cargo pode abrir. */
export function LotCode({ lote }: { lote: Lote }) {
  const { t } = useI18n()
  const { onOpenLote } = useDashboard()
  if (!onOpenLote) return <span className="font-mono text-xs text-ink">{lote.code}</span>
  return (
    <RowLink onClick={() => onOpenLote(lote.id)} label={`${t.dashboard.openLote}: ${lote.code}`}>
      {lote.code}
    </RowLink>
  )
}

/** Período dos painéis (com outros filtros ao lado, se houver). */
export function PeriodFilters({ children, extraActive = false, onClearExtra }: { children?: ReactNode; extraActive?: boolean; onClearExtra?: () => void }) {
  const { t } = useI18n()
  const { period, setPeriod } = useDashboard()
  return (
    <FilterBar
      active={!!period.from || !!period.to || extraActive}
      onClear={() => {
        setPeriod({ from: '', to: '' })
        onClearExtra?.()
      }}
    >
      <DateRangeFilter label={t.dashboard.period} from={period.from} to={period.to} onChange={(from, to) => setPeriod({ from, to })} />
      {children}
    </FilterBar>
  )
}

/** Título de bloco dentro de um cartão. */
export function BlockTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold text-ink">{children}</h3>
}
