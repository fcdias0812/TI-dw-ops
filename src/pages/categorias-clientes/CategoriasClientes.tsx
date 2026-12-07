import { Eye, FileSpreadsheet, Pencil, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { categoryStages, useClientes, type ClientCategory } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { CategoriaFormDialog } from './CategoriaFormDialog'
import { StockSheetDialog } from './StockSheetDialog'

interface CategoriasClientesProps {
  /** Cargo com permissão Editar; só Ver = consulta, sem alterar. */
  editable: boolean
}

/**
 * Cadastros › Categorias de clientes. As categorias são fixas (ITAD, DMD,
 * Destruição): não se cadastra, desativa nem exclui. Em cada uma muda o nome,
 * importa o modelo da planilha e monta os pré-sets (etapas do lote).
 */
export function CategoriasClientes({ editable }: CategoriasClientesProps) {
  const { t, formatNumber } = useI18n()
  const { categories, categoryLabel, clientes, stockSheet } = useClientes()
  const c = t.categoriasClientes
  const [editing, setEditing] = useState<ClientCategory | null>(null)
  const [editingStock, setEditingStock] = useState(false)
  const stockColumns = stockSheet.template?.columns ?? []
  const stockMapped = stockColumns.filter((col) => stockSheet.mapping[col.key]).length

  const columns: Column<ClientCategory>[] = [
    { key: 'name', header: c.colName, kind: 'text', render: (x) => <span className="font-medium">{categoryLabel(x.id)}</span> },
    {
      key: 'stages',
      header: c.colStages,
      kind: 'text',
      render: (x) => (
        <span className="block min-w-48 text-sm text-muted">
          {categoryStages(x)
            .map((s) => t.lotes.stages[s])
            .join(' → ')}
        </span>
      ),
    },
    {
      key: 'template',
      header: c.colTemplate,
      kind: 'status',
      render: (x) =>
        x.template ? (
          <span className="block max-w-56 truncate text-ink" title={x.template.fileName}>
            {x.template.fileName}
          </span>
        ) : (
          <StatusBadge tone="neutral" label={c.noTemplateBadge} />
        ),
    },
    { key: 'presets', header: c.colPresets, kind: 'number', render: (x) => formatNumber(x.presets?.length ?? 0) },
    {
      key: 'clients',
      header: c.colClients,
      kind: 'number',
      render: (x) => formatNumber(clientes.filter((cl) => cl.categoryId === x.id).length),
    },
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <Tooltip content={editable ? c.edit : t.common.view}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={fill(editable ? c.rowEdit : t.common.viewItem, { name: categoryLabel(x.id) })}
            onClick={() => setEditing(x)}
          >
            {editable ? <Pencil aria-hidden /> : <Eye aria-hidden />}
          </Button>
        </Tooltip>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">{c.note}</Alert>

      {/* PLANILHA DO ESTOQUE (a mesma para todos os clientes) */}
      <Card>
        <CardHeader
          title={t.sheets.stockTitle}
          description={t.sheets.stockDescription}
          actions={
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0"
              icon={editable ? <Settings2 className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              onClick={() => setEditingStock(true)}
            >
              {editable ? t.sheets.stockConfigure : t.common.view}
            </Button>
          }
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm">
          {stockSheet.template ? (
            <>
              <span className="flex min-w-0 items-center gap-2 text-ink">
                <FileSpreadsheet className="size-4 shrink-0 text-subtle" aria-hidden />
                <span className="truncate" title={stockSheet.template.fileName}>
                  {stockSheet.template.fileName}
                </span>
              </span>
              <StatusBadge
                tone={stockMapped > 0 ? 'success' : 'warning'}
                label={fill(t.sheets.stockColumnsMapped, { mapped: formatNumber(stockMapped), total: formatNumber(stockColumns.length) })}
              />
            </>
          ) : (
            <StatusBadge tone="neutral" label={t.sheets.stockNoTemplate} />
          )}
        </div>
      </Card>

      <Table columns={columns} rows={categories} rowKey={(x) => x.id} empty={t.clientes.empty} />

      <Dialog open={editingStock} onOpenChange={setEditingStock}>
        {editingStock && <StockSheetDialog readOnly={!editable} onDone={() => setEditingStock(false)} />}
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <CategoriaFormDialog key={editing.id} category={editing} readOnly={!editable} onDone={() => setEditing(null)} />
        )}
      </Dialog>
    </div>
  )
}
