import { Trash2 } from 'lucide-react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { useUsers, type User } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/**
 * Janela "Excluir usuário". Só exclui quem não tem nada salvo no sistema
 * com o nome dele; caso contrário explica e sugere desativar.
 */
export function DeleteUserDialog({ user, onDone }: { user: User; onDone: () => void }) {
  const { t } = useI18n()
  const { remove, recordsOf } = useUsers()
  const u = t.users
  const blocked = recordsOf(user.id) > 0

  function handleDelete() {
    if (remove(user.id).ok) onDone()
  }

  return (
    <DialogContent size="confirm" title={u.removeTitle} closeLabel={t.versions.close}>
      {blocked ? (
        <Alert tone="danger">{u.removeBlocked}</Alert>
      ) : (
        <p className="text-sm text-muted">{fill(u.removeConfirm, { name: user.name, login: user.login })}</p>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{blocked ? t.versions.close : t.common.cancel}</Button>
        </DialogClose>
        {!blocked && (
          <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={handleDelete}>
            {u.removeAction}
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}
