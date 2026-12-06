import { Button } from '../../components/ui/Button'
import { CheckMatrix } from '../../components/ui/CheckMatrix'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import type { CategoryPreset, CategoryTemplate } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { columnsCountLabel } from './template-logic'

interface PresetMatrixDialogProps {
  template: CategoryTemplate
  /** Pré-sets como estão na janela da categoria (ainda não salvos, inclusive). */
  presets: CategoryPreset[]
}

/** Quadro só de consulta: colunas da planilha × pré-sets, para conferir a seleção. */
export function PresetMatrixDialog({ template, presets }: PresetMatrixDialogProps) {
  const { t, formatNumber } = useI18n()
  const c = t.categoriasClientes
  const keys = new Set(template.columns.map((col) => col.key))
  const used = new Set(presets.flatMap((p) => p.columns).filter((key) => keys.has(key)))

  return (
    <DialogContent
      title={c.matrixTitle}
      description={fill(c.matrixDescription, { sheet: template.workSheet, row: formatNumber(template.headerRow) })}
      closeLabel={t.versions.close}
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          {fill(c.matrixSummary, { used: formatNumber(used.size), total: formatNumber(template.columns.length) })}
        </p>
        <CheckMatrix
          rowHeader={c.matrixRowHeader}
          rows={template.columns.map((col) => ({
            id: col.key,
            badge: col.key,
            label: col.title,
            description: col.groups.length > 0 ? col.groups.join(' › ') : undefined,
          }))}
          columns={presets.map((p) => ({
            id: p.id,
            label: p.name,
            note: columnsCountLabel(p.columns.length, c, formatNumber),
          }))}
          value={Object.fromEntries(presets.map((p) => [p.id, p.columns]))}
        />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.versions.close}</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}
