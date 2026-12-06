import { Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { useI18n } from '../../i18n/context'

/** Confirmação de excluir (feriado, férias, equipamento): botão vermelho à direita e Cancelar ao lado. */
export function RemoveDialog({ title, message, onConfirm }: { title: string; message: string; onConfirm: () => void }) {
  const { t } = useI18n()
  return (
    <DialogContent size="confirm" title={title} closeLabel={t.versions.close}>
      <p className="text-sm text-muted">{message}</p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={onConfirm}>
          {t.sla.remove}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
