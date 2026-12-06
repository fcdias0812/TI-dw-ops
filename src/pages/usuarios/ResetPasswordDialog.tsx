import { Check, Copy, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { useUsers, type User } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/** Janela "Redefinir senha": confirma, gera a senha nova e mostra uma única vez. */
export function ResetPasswordDialog({ user }: { user: User }) {
  const { t } = useI18n()
  const { resetPassword } = useUsers()
  const u = t.users
  const [password, setPassword] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function generate() {
    const result = await resetPassword(user.id)
    if (result.ok) setPassword(result.value)
  }

  async function copy() {
    if (!password) return
    await navigator.clipboard.writeText(password)
    setCopied(true)
  }

  return (
    <DialogContent size="confirm" title={u.resetTitle} closeLabel={t.versions.close}>
      {password === null ? (
        <>
          <p className="text-sm text-muted">{fill(u.resetConfirm, { name: user.name })}</p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">{t.common.cancel}</Button>
            </DialogClose>
            <Button icon={<KeyRound className="size-4" aria-hidden />} onClick={generate}>
              {u.resetAction}
            </Button>
          </DialogFooter>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{fill(u.resetDone, { name: user.name })}</p>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-border-strong bg-canvas px-3 py-2">
            <code className="flex-1 font-mono text-base font-semibold tracking-wider text-ink select-all">{password}</code>
            <Button
              size="sm"
              variant="secondary"
              onClick={copy}
              icon={copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            >
              {copied ? t.common.copied : t.common.copy}
            </Button>
          </div>
          <Alert tone="warning" className="mt-3">
            {u.resetNote}
          </Alert>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">{t.versions.close}</Button>
            </DialogClose>
          </DialogFooter>
        </>
      )}
    </DialogContent>
  )
}
