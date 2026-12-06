import { Trash2 } from 'lucide-react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { useClientes, type Cliente } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/**
 * Janela "Excluir cliente": confirma antes de apagar de vez. Cliente com lotes
 * não pode ser excluído; a janela explica e sugere desativar.
 */
export function DeleteClienteDialog({ cliente, onDone }: { cliente: Cliente; onDone: () => void }) {
  const { t } = useI18n()
  const { remove, inUse } = useClientes()
  const c = t.clientes
  const blocked = inUse(cliente.id)

  function handleDelete() {
    if (remove(cliente.id).ok) onDone()
  }

  return (
    <DialogContent size="confirm" title={c.removeTitle} closeLabel={t.versions.close}>
      {blocked ? (
        <Alert tone="danger">{c.removeBlocked}</Alert>
      ) : (
        <p className="text-sm text-muted">{fill(c.removeConfirm, { name: cliente.name })}</p>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{blocked ? t.versions.close : t.common.cancel}</Button>
        </DialogClose>
        {!blocked && (
          <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={handleDelete}>
            {c.removeAction}
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}
