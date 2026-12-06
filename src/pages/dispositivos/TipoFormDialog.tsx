import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { CheckList, Checkbox } from '../../components/ui/CheckList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { LocalizedFields } from '../../components/ui/LocalizedFields'
import { DEVICE_FIELDS, type DeviceField } from '../../config/devices'
import { nameIn, useDevices, type DeviceType, type LocalizedName } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

interface TipoFormDialogProps {
  /** Sem categoria = cadastro; com categoria = edição. */
  tipo?: DeviceType
  onDone: () => void
}

/** Janela de cadastrar/editar categoria: nome, informações pedidas e perguntas. */
export function TipoFormDialog({ tipo, onDone }: TipoFormDialogProps) {
  const { t, lang } = useI18n()
  const { questions, createType, updateType } = useDevices()
  const p = t.dispositivos
  const d = t.devices
  const [name, setName] = useState<LocalizedName>(tipo?.name ?? { 'pt-BR': '' })
  const [fields, setFields] = useState<DeviceField[]>(tipo?.fields ?? ['serial', 'patrimonio', 'marca', 'modelo'])
  const [chosen, setChosen] = useState<string[]>(tipo?.questions ?? [])
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  const text = (id: string) => nameIn(questions.find((q) => q.id === id)?.text, lang)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name['pt-BR'].trim()) return
    const input = { name, fields, questions: chosen }
    const result = tipo ? updateType(tipo.id, input) : createType(input)
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent
      title={tipo ? p.editTypeTitle : p.createTypeTitle}
      description={tipo ? p.editTypeDescription : p.createTypeDescription}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <LocalizedFields
          label={p.typeName}
          value={name}
          onChange={(v) => {
            setName(v)
            setNameTaken(false)
          }}
          required
          error={nameTaken ? p.typeNameTaken : submitted && !name['pt-BR'].trim() ? p.required : undefined}
          hint={p.nameHint}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-ink">{p.fieldsTitle}</legend>
          <p className="text-xs text-subtle">{p.fieldsHint}</p>
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-xl border border-border p-3 sm:grid-cols-2">
            {DEVICE_FIELDS.map((f) => (
              <Checkbox
                key={f}
                label={d.fields[f]}
                description={f === 'serial' ? p.serialAlways : undefined}
                // o serial é a chave do equipamento: sempre pedido
                checked={f === 'serial' || fields.includes(f)}
                disabled={f === 'serial'}
                onChange={(on) => setFields((prev) => (on ? [...prev, f] : prev.filter((x) => x !== f)))}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-ink">{p.questionsTitle}</legend>
          <p className="text-xs text-subtle">{p.questionsHint}</p>
          {questions.length === 0 ? (
            <p className="text-sm text-subtle">{p.noQuestions}</p>
          ) : (
            <CheckList
              searchLabel={p.searchQuestions}
              items={questions.map((q) => ({
                id: q.id,
                label: nameIn(q.text, lang),
                description: q.dependsOn
                  ? fill(p.onlyWhen, { question: text(q.dependsOn.questionId), answer: q.dependsOn.when ? t.common.yes : t.common.no })
                  : undefined,
              }))}
              value={chosen}
              onChange={setChosen}
            />
          )}
        </fieldset>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{tipo ? p.save : p.create}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
