import { UserRoundPen } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Select } from '../../components/ui/Select'
import { currentResponsible, useLotes, type Lote, type LoteError } from '../../data/lotes-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/**
 * Janela "Trocar responsável": o período de quem está agora termina neste
 * momento e o do novo começa (fica no histórico do lote e na auditoria).
 */
export function ResponsibleDialog({ lote, onDone }: { lote: Lote; onDone: () => void }) {
  const { t, lang, formatDateTime } = useI18n()
  const { users } = useUsers()
  const { setResponsible } = useLotes()
  const l = t.lotes
  const current = currentResponsible(lote)
  const currentName = current ? (users.find((u) => u.id === current.userId)?.name ?? current.userName) : '—'

  const options = users
    .filter((u) => u.active && u.id !== current?.userId)
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map((u) => ({ value: u.id, label: u.name }))
  const [userId, setUserId] = useState(options[0]?.value ?? '')
  const [error, setError] = useState<LoteError | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!userId) return
    const result = setResponsible(lote.id, userId)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent
      title={l.responsibleTitle}
      description={fill(l.responsibleDescription, { code: lote.code })}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-ink">{l.currentResponsible}</span>
          <span className="text-sm text-ink">{currentName}</span>
          {current && <span className="text-xs text-subtle">{fill(l.since, { date: formatDateTime(new Date(current.from)) })}</span>}
        </div>

        {options.length === 0 ? (
          <Alert tone="warning">{l.noOtherUsers}</Alert>
        ) : (
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-sm font-medium text-ink">
              {l.newResponsible}
              <span className="ml-0.5 text-danger">*</span>
            </span>
            <Select
              label={l.newResponsible}
              value={userId}
              onChange={(v) => {
                setUserId(v)
                setError(null)
              }}
              options={options}
              className="w-full"
            />
            {error === 'invalidUser' && <p className="text-xs text-danger-ink">{l.invalidUser}</p>}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{options.length === 0 ? t.versions.close : t.common.cancel}</Button>
          </DialogClose>
          {options.length > 0 && (
            <Button type="submit" icon={<UserRoundPen className="size-4" aria-hidden />}>
              {l.changeResponsible}
            </Button>
          )}
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
