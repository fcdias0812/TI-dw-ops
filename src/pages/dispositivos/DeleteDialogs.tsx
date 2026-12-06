import { Trash2 } from 'lucide-react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { nameIn, useDevices, type DeviceQuestion, type DeviceType } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

interface ConfirmProps {
  title: string
  /** Não pode excluir: explica por quê (e o que fazer). */
  blocked?: string
  message: string
  onConfirm: () => void
}

function ConfirmDelete({ title, blocked, message, onConfirm }: ConfirmProps) {
  const { t } = useI18n()
  return (
    <DialogContent size="confirm" title={title} closeLabel={t.versions.close}>
      {blocked ? <Alert tone="danger">{blocked}</Alert> : <p className="text-sm text-muted">{message}</p>}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{blocked ? t.versions.close : t.common.cancel}</Button>
        </DialogClose>
        {!blocked && (
          <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={onConfirm}>
            {t.dispositivos.removeAction}
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}

/** Excluir categoria: com equipamentos conferidos, não pode (só desativar). */
export function DeleteTipoDialog({ tipo, onDone }: { tipo: DeviceType; onDone: () => void }) {
  const { t, lang } = useI18n()
  const { removeType, typeInUse } = useDevices()
  const p = t.dispositivos
  return (
    <ConfirmDelete
      title={p.removeTypeTitle}
      blocked={typeInUse(tipo.id) ? p.removeTypeBlocked : undefined}
      message={fill(p.removeTypeConfirm, { name: nameIn(tipo.name, lang) })}
      onConfirm={() => removeType(tipo.id).ok && onDone()}
    />
  )
}

/** Excluir pergunta: já respondida em algum equipamento, ou com outra dependendo dela, não pode. */
export function DeletePerguntaDialog({ pergunta, onDone }: { pergunta: DeviceQuestion; onDone: () => void }) {
  const { t, lang } = useI18n()
  const { removeQuestion, questionInUse } = useDevices()
  const p = t.dispositivos
  return (
    <ConfirmDelete
      title={p.removeQuestionTitle}
      blocked={questionInUse(pergunta.id) ? p.removeQuestionBlocked : undefined}
      message={fill(p.removeQuestionConfirm, { name: nameIn(pergunta.text, lang) })}
      onConfirm={() => removeQuestion(pergunta.id).ok && onDone()}
    />
  )
}
