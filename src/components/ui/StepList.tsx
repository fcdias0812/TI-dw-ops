import { ArrowDown, ArrowUp, Eye, Pencil, Trash2 } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { Button } from './Button'
import { Tooltip } from './Tooltip'

export interface StepItem {
  id: string
  title: string
  /** Detalhe curto (ex.: "6 colunas"). */
  description?: string
}

interface StepListProps {
  items: StepItem[]
  /** Texto quando não há etapas. */
  empty: string
  onMove?: (id: string, direction: -1 | 1) => void
  onEdit?: (id: string) => void
  onRemove?: (id: string) => void
  /** Só consulta: o botão vira "Ver" e não há subir/descer/excluir. */
  readOnly?: boolean
}

/**
 * Lista numerada de etapas, na ordem em que são usadas (ex.: pré-sets do lote).
 * Setas para mudar a ordem, lápis para editar e lixeira (vermelha) por último.
 */
export function StepList({ items, empty, onMove, onEdit, onRemove, readOnly }: StepListProps) {
  const { t } = useI18n()
  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-border-strong px-4 py-5 text-center text-sm text-subtle">{empty}</p>
  }
  return (
    <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-ink"
            aria-hidden
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{item.title}</p>
            {item.description && <p className="text-xs text-subtle">{item.description}</p>}
          </div>
          <div className="flex shrink-0 items-center">
            {!readOnly && onMove && (
              <>
                <Tooltip content={t.common.moveUp}>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={fill(t.common.moveUpItem, { name: item.title })}
                    disabled={index === 0}
                    onClick={() => onMove(item.id, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                </Tooltip>
                <Tooltip content={t.common.moveDown}>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={fill(t.common.moveDownItem, { name: item.title })}
                    disabled={index === items.length - 1}
                    onClick={() => onMove(item.id, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                </Tooltip>
              </>
            )}
            {onEdit && (
              <Tooltip content={readOnly ? t.common.view : t.common.edit}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fill(readOnly ? t.common.viewItem : t.common.editItem, { name: item.title })}
                  onClick={() => onEdit(item.id)}
                >
                  {readOnly ? <Eye aria-hidden /> : <Pencil aria-hidden />}
                </Button>
              </Tooltip>
            )}
            {!readOnly && onRemove && (
              <Tooltip content={t.common.remove}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fill(t.common.removeItem, { name: item.title })}
                  onClick={() => onRemove(item.id)}
                >
                  {/* cor no ícone: a classe do botão "ghost" já define a cor do texto */}
                  <Trash2 className="text-danger" aria-hidden />
                </Button>
              </Tooltip>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
