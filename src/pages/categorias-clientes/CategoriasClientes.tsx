import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { useClientes, type ClientCategory } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { CategoriaFormDialog } from './CategoriaFormDialog'

interface CategoriasClientesProps {
  /** Cargo com permissão Editar; só Ver = lista sem o botão de editar. */
  editable: boolean
}

/**
 * Cadastros › Categorias de clientes. As categorias são fixas (ITAD, DMD,
 * Destruição): não se cadastra, desativa nem exclui — só muda o nome.
 */
export function CategoriasClientes({ editable }: CategoriasClientesProps) {
  const { t, formatNumber } = useI18n()
  const { categories, categoryLabel, clientes } = useClientes()
  const c = t.categoriasClientes
  const [editing, setEditing] = useState<ClientCategory | null>(null)

  const allColumns: (Column<ClientCategory> | false)[] = [
    { key: 'name', header: c.colName, kind: 'text', render: (x) => <span className="font-medium">{categoryLabel(x.id)}</span> },
    {
      key: 'clients',
      header: c.colClients,
      kind: 'number',
      render: (x) => formatNumber(clientes.filter((cl) => cl.categoryId === x.id).length),
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <Tooltip content={c.edit}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={fill(c.rowEdit, { name: categoryLabel(x.id) })}
            onClick={() => setEditing(x)}
          >
            <Pencil aria-hidden />
          </Button>
        </Tooltip>
      ),
    },
  ]
  const columns = allColumns.filter((col): col is Column<ClientCategory> => col !== false)

  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">{c.note}</Alert>

      <Table columns={columns} rows={categories} rowKey={(x) => x.id} empty={t.clientes.empty} />

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && <CategoriaFormDialog key={editing.id} category={editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </div>
  )
}
