import { Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { useClientes, type Cliente } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/** Janela "Excluir cliente": confirma antes de apagar de vez. */
export function DeleteClienteDialog({ cliente, onDone }: { cliente: Cliente; onDone: () => void }) {
  const { t } = useI18n()
  const { remove } = useClientes()
  const c = t.clientes

  function handleDelete() {
    if (remove(cliente.id).ok) onDone()
  }

  return (
    <DialogContent size="confirm" title={c.removeTitle} closeLabel={t.versions.close}>
      <p className="text-sm text-muted">{fill(c.removeConfirm, { name: cliente.name })}</p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={handleDelete}>
          {c.removeAction}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
