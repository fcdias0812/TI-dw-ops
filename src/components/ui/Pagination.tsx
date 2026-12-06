import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { Button } from './Button'
import { Select } from './Select'
import { Tooltip } from './Tooltip'
import { PAGE_SIZES, type PageSize } from '../../lib/list'

interface PaginationProps {
  /** Total de linhas (depois da busca e dos filtros). */
  total: number
  page: number
  pageSize: PageSize
  onPageChange: (page: number) => void
  onPageSizeChange: (size: PageSize) => void
}

/**
 * Embaixo da lista: quantas linhas por página (10, 25 ou 50), "1–10 de 57" e
 * os botões de página anterior/próxima.
 */
export function Pagination({ total, page, pageSize, onPageChange, onPageSizeChange }: PaginationProps) {
  const { t, formatNumber } = useI18n()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <div className="flex items-center gap-2">
        <span aria-hidden>{t.table.pageSize}</span>
        <Select
          label={t.table.pageSize}
          value={String(pageSize)}
          onChange={(v) => onPageSizeChange(Number(v) as PageSize)}
          options={PAGE_SIZES.map((n) => ({ value: String(n), label: formatNumber(n) }))}
          className="min-w-20"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="tabular-nums" aria-live="polite">
          {fill(t.table.range, { from: formatNumber(from), to: formatNumber(to), total: formatNumber(total) })}
        </span>
        <Tooltip content={t.table.previous}>
          <Button
            variant="secondary"
            size="icon"
            className="size-9"
            aria-label={t.table.previous}
            disabled={current <= 1}
            onClick={() => onPageChange(current - 1)}
            icon={<ChevronLeft aria-hidden />}
          />
        </Tooltip>
        <Tooltip content={t.table.next}>
          <Button
            variant="secondary"
            size="icon"
            className="size-9"
            aria-label={t.table.next}
            disabled={current >= pages}
            onClick={() => onPageChange(current + 1)}
            icon={<ChevronRight aria-hidden />}
          />
        </Tooltip>
      </div>
    </div>
  )
}
