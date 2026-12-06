import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { useLotes, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

/**
 * Etapa Instalação do SO: registra, para o lote todo, se a instalação deu certo.
 * É opcional (o lote avança sem o registro).
 */
export function OsInstallCard({ lote, editable }: { lote: Lote; editable: boolean }) {
  const { t, formatDateTime } = useI18n()
  const o = t.os
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const result = lote.osInstall

  return (
    <Card>
      <CardHeader title={o.title} description={o.description} />
      <div className="flex flex-col items-start gap-3 p-5">
        {result ? (
          <Alert tone={result.ok ? 'success' : 'danger'} className="w-full">
            <p className="font-semibold">{result.ok ? o.okTitle : o.failedTitle}</p>
            {result.note && <p className="mt-0.5 break-words">{result.note}</p>}
            <p className="mt-0.5 text-xs opacity-80">
              {fill(o.recorded, { name: result.by.name, date: formatDateTime(new Date(result.at)) })}
            </p>
          </Alert>
        ) : (
          <p className="text-sm text-subtle">{o.none}</p>
        )}
        {notice && (
          <p className="text-sm text-success-ink" aria-live="polite">
            {notice}
          </p>
        )}
        {editable && (
          <Button
            variant={result ? 'secondary' : 'primary'}
            onClick={() => {
              setNotice(null)
              setOpen(true)
            }}
          >
            {result ? o.change : o.register}
          </Button>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <OsInstallDialog
            lote={lote}
            onDone={() => {
              setOpen(false)
              setNotice(o.saved)
            }}
          />
        )}
      </Dialog>
    </Card>
  )
}

function OsInstallDialog({ lote, onDone }: { lote: Lote; onDone: () => void }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { setOsInstall } = useLotes()
  const o = t.os
  const [ok, setOk] = useState<'yes' | 'no'>(lote.osInstall?.ok === false ? 'no' : 'yes')
  const [note, setNote] = useState(lote.osInstall?.note ?? '')
  const [error, setError] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    const saved = setOsInstall(lote.id, ok === 'yes', note, { id: user.id, name: user.name })
    if (saved.ok) onDone()
    else setError(true)
  }

  return (
    <DialogContent
      size="confirm"
      title={o.dialogTitle}
      description={fill(o.dialogDescription, { code: lote.code })}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {o.result}
          </span>
          <SegmentedControl
            label={o.result}
            value={ok}
            onChange={setOk}
            options={[
              { value: 'yes', label: o.ok },
              { value: 'no', label: o.failed },
            ]}
          />
        </div>
        <Field label={o.note} hint={o.noteHint} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        {error && <Alert tone="danger">{t.lotes.stageError}</Alert>}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{o.save}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
