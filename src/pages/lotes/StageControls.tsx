import { ArrowRight, CheckCheck, Undo2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import type { ProcessingStage } from '../../config/processing'
import { useAuth } from '../../auth/context'
import { useCargos } from '../../data/cargos-context'
import { currentStage, loteRoute, useLotes, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

type DialogKind = 'advance' | 'finish' | 'return' | null

interface StageControlsProps {
  lote: Lote
  /** Botão entre Voltar etapa e Avançar (ex.: Adicionar equipamento); aparece também para quem não pode mudar a etapa. */
  extra?: ReactNode
  /** O que falta para poder avançar: com isto, Avançar fica desligado e o texto aparece. */
  advanceBlocked?: string
}

/**
 * Botões de etapa do lote, só para quem tem a permissão especial "Mudar a etapa do lote"
 * (Administração › Cargos; o Administrador sempre tem — o gestor avalia o trabalho antes de
 * passar adiante): avançar (ou finalizar, na última etapa) e voltar, com observação obrigatória.
 */
export function StageControls({ lote, extra, advanceBlocked }: StageControlsProps) {
  const { t, formatDateTime } = useI18n()
  const { user } = useAuth()
  const l = t.lotes
  const [dialog, setDialog] = useState<DialogKind>(null)
  const { can } = useCargos()
  const canChange = can(user?.role, 'stageControl')
  const stage = currentStage(lote)
  // só as etapas por onde este lote passa
  const route = loteRoute(lote)
  const index = route.indexOf(stage)
  const next = route[index + 1] as ProcessingStage | undefined
  const finished = !!lote.finishedAt
  // no lote finalizado, pode reabrir também na última etapa
  const canReturn = index > 0 || finished

  return (
    <div className="flex flex-col gap-3">
      {finished && (
        <Alert tone="success">
          {fill(l.finishedNote, { date: formatDateTime(new Date(lote.finishedAt!)), name: lote.finishedBy?.name ?? '—' })}
        </Alert>
      )}
      {!finished && advanceBlocked && <p className="text-sm text-subtle sm:text-right">{advanceBlocked}</p>}
      {canChange ? (
        <div className="flex flex-wrap justify-end gap-3">
          {canReturn && (
            <Button variant="secondary" icon={<Undo2 className="size-4" aria-hidden />} onClick={() => setDialog('return')}>
              {l.returnStage}
            </Button>
          )}
          {extra}
          {!finished &&
            (next ? (
              <Button icon={<ArrowRight className="size-4" aria-hidden />} disabled={!!advanceBlocked} onClick={() => setDialog('advance')}>
                {fill(l.advanceTo, { stage: l.stages[next] })}
              </Button>
            ) : (
              <Button icon={<CheckCheck className="size-4" aria-hidden />} disabled={!!advanceBlocked} onClick={() => setDialog('finish')}>
                {l.finishLote}
              </Button>
            ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!finished && <p className="text-sm text-subtle">{l.stageAdminOnly}</p>}
          {extra}
        </div>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        {dialog === 'advance' && next && (
          <ConfirmStage
            title={l.advanceTitle}
            message={fill(l.advanceConfirm, { code: lote.code, from: l.stages[stage], to: l.stages[next] })}
            button={l.advanceButton}
            lote={lote}
            action="advance"
            onDone={() => setDialog(null)}
          />
        )}
        {dialog === 'finish' && (
          <ConfirmStage
            title={l.finishLote}
            message={fill(l.finishConfirm, { code: lote.code })}
            button={l.finishButton}
            lote={lote}
            action="finish"
            onDone={() => setDialog(null)}
          />
        )}
        {dialog === 'return' && <ReturnStageDialog lote={lote} onDone={() => setDialog(null)} />}
      </Dialog>
    </div>
  )
}

/** Confirmação de avançar ou finalizar. */
function ConfirmStage({
  title,
  message,
  button,
  lote,
  action,
  onDone,
}: {
  title: string
  message: string
  button: string
  lote: Lote
  action: 'advance' | 'finish'
  onDone: () => void
}) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { advanceStage, finishLote } = useLotes()
  const [error, setError] = useState(false)

  function confirm() {
    if (!user) return
    const by = { id: user.id, name: user.name }
    const result = action === 'advance' ? advanceStage(lote.id, by) : finishLote(lote.id, by)
    if (result.ok) onDone()
    else setError(true)
  }

  return (
    <DialogContent size="confirm" title={title} closeLabel={t.versions.close}>
      <p className="text-sm text-muted">{message}</p>
      {error && <Alert tone="danger">{t.lotes.stageError}</Alert>}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button onClick={confirm}>{button}</Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Voltar para uma etapa anterior, com o motivo. */
function ReturnStageDialog({ lote, onDone }: { lote: Lote; onDone: () => void }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { returnStage } = useLotes()
  const l = t.lotes
  const route = loteRoute(lote)
  const index = route.indexOf(currentStage(lote))
  // etapas anteriores do lote; no lote finalizado, também a última
  const options = route.slice(0, lote.finishedAt ? index + 1 : index)
  const [stage, setStage] = useState<ProcessingStage>(options[options.length - 1])
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (!user || !note.trim()) return
    const result = returnStage(lote.id, stage, note, { id: user.id, name: user.name })
    if (result.ok) onDone()
    else setError(result.error === 'timersRunning' ? t.timer.returnBlocked : l.stageError)
  }

  return (
    <DialogContent size="confirm" title={l.returnStage} description={l.returnDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {l.returnTo}
          </span>
          <Select<ProcessingStage>
            label={l.returnTo}
            value={stage}
            onChange={setStage}
            options={options.map((s) => ({ value: s, label: l.stages[s] }))}
            className="h-10 w-full"
          />
        </div>
        <Field
          label={l.returnNote}
          hint={l.returnNoteHint}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          required
          maxLength={500}
          error={submitted && !note.trim() ? l.noteRequired : undefined}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{l.returnStage}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
