import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { LocalizedFields } from '../../components/ui/LocalizedFields'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Select } from '../../components/ui/Select'
import { YesNoSwitch } from '../../components/ui/YesNoSwitch'
import { makesCycle, nameIn, useDevices, type DeviceQuestion, type DevicesError, type LocalizedName } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'

interface PerguntaFormDialogProps {
  /** Sem pergunta = cadastro; com pergunta = edição. */
  pergunta?: DeviceQuestion
  onDone: () => void
}

/** Sem condição: a pergunta sempre aparece. */
const ALWAYS = '__always__'

/** Janela de cadastrar/editar pergunta: texto, condição para aparecer e se a resposta Sim é um bloqueio. */
export function PerguntaFormDialog({ pergunta, onDone }: PerguntaFormDialogProps) {
  const { t, lang } = useI18n()
  const { questions, createQuestion, updateQuestion } = useDevices()
  const p = t.dispositivos
  const [text, setText] = useState<LocalizedName>(pergunta?.text ?? { 'pt-BR': '' })
  const [parent, setParent] = useState(pergunta?.dependsOn?.questionId ?? ALWAYS)
  const [when, setWhen] = useState<'yes' | 'no'>(pergunta?.dependsOn?.when === true ? 'yes' : 'no')
  const [isBlock, setIsBlock] = useState(!!pergunta?.block)
  const [block, setBlock] = useState<LocalizedName>(pergunta?.block ?? { 'pt-BR': '' })
  const [isComponent, setIsComponent] = useState(!!pergunta?.component)
  const [component, setComponent] = useState<LocalizedName>(pergunta?.component ?? { 'pt-BR': '' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<DevicesError | null>(null)

  // não pode depender dela mesma, nem de uma que (direta ou indiretamente) depende dela
  const parentOptions = questions
    .filter((q) => q.id !== pergunta?.id && !(pergunta && makesCycle(questions, pergunta.id, q.id)))
    .map((q) => ({ value: q.id, label: nameIn(q.text, lang) }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!text['pt-BR'].trim() || (isBlock && !block['pt-BR'].trim()) || (isComponent && !component['pt-BR'].trim())) return
    const input = {
      text,
      dependsOn: parent === ALWAYS ? undefined : { questionId: parent, when: when === 'yes' },
      block: isBlock ? block : undefined,
      component: isComponent ? component : undefined,
    }
    const result = pergunta ? updateQuestion(pergunta.id, input) : createQuestion(input)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent
      title={pergunta ? p.editQuestionTitle : p.createQuestionTitle}
      description={pergunta ? p.editQuestionDescription : p.createQuestionDescription}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <LocalizedFields
          label={p.questionText}
          value={text}
          onChange={(v) => {
            setText(v)
            if (error === 'nameTaken') setError(null)
          }}
          required
          error={error === 'nameTaken' ? p.questionNameTaken : submitted && !text['pt-BR'].trim() ? p.required : undefined}
          hint={p.nameHint}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {p.dependsOnLabel}
          </span>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select
              label={p.dependsOnLabel}
              value={parent}
              onChange={(v) => {
                setParent(v)
                if (error === 'cycle') setError(null)
              }}
              options={[{ value: ALWAYS, label: p.dependsOnAlways }, ...parentOptions]}
              className="h-10 w-full sm:max-w-sm"
            />
            {parent !== ALWAYS && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted" aria-hidden>
                  {p.dependsOnAnswer}
                </span>
                <SegmentedControl
                  label={p.dependsOnAnswer}
                  value={when}
                  onChange={setWhen}
                  options={[
                    { value: 'yes', label: t.common.yes },
                    { value: 'no', label: t.common.no },
                  ]}
                />
              </div>
            )}
          </div>
          <p className="text-xs text-subtle">{p.dependsOnHint}</p>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <div>
            <YesNoSwitch
              label={p.isBlock}
              checked={isBlock}
              onChange={(on) => {
                setIsBlock(on)
                // bloqueio e componente não andam juntos
                if (on) setIsComponent(false)
              }}
            />
            <p className="text-xs text-subtle">{p.isBlockHint}</p>
          </div>
          {isBlock && (
            <LocalizedFields
              label={p.blockName}
              value={block}
              onChange={setBlock}
              required
              error={submitted && !block['pt-BR'].trim() ? p.required : undefined}
            />
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <div>
            <YesNoSwitch
              label={p.isComponent}
              checked={isComponent}
              onChange={(on) => {
                setIsComponent(on)
                if (on) setIsBlock(false)
              }}
            />
            <p className="text-xs text-subtle">{p.isComponentHint}</p>
          </div>
          {isComponent && (
            <LocalizedFields
              label={p.componentName}
              value={component}
              onChange={setComponent}
              required
              error={submitted && !component['pt-BR'].trim() ? p.required : undefined}
            />
          )}
        </div>

        {error === 'cycle' && <Alert tone="danger">{p.cycle}</Alert>}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{pergunta ? p.save : p.create}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
