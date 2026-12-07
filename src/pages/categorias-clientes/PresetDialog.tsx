import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { CheckList } from '../../components/ui/CheckList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import type { ProcessingStage } from '../../config/processing'
import { PRESET_STAGES, suggestMapping, type ColumnMapping } from '../../config/sheets'
import type { CategoryPreset, TemplateColumn } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { MappingEditor } from './MappingEditor'

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

interface PresetDialogProps {
  /** Sem pré-set = novo. */
  preset?: CategoryPreset
  columns: TemplateColumn[]
  /** Nomes dos outros pré-sets da categoria (o nome não pode repetir). */
  otherNames: string[]
  /** Etapas dos lotes da categoria (as que o pré-set pode usar). */
  stages: ProcessingStage[]
  readOnly?: boolean
  onSave: (preset: CategoryPreset) => void
}

const NO_STAGE = '__none'

/**
 * Janela do pré-set (dentro de <Dialog>): nome, etapa em que a planilha é gerada,
 * as colunas da planilha que ele usa e o que vai em cada uma.
 */
export function PresetDialog({ preset, columns, otherNames, stages, readOnly, onSave }: PresetDialogProps) {
  const { t } = useI18n()
  const c = t.categoriasClientes
  const s = t.sheets
  const [name, setName] = useState(preset?.name ?? '')
  const [stage, setStage] = useState<ProcessingStage | typeof NO_STAGE>(preset?.stage ?? NO_STAGE)
  const [selected, setSelected] = useState<string[]>(preset?.columns ?? [])
  const [mapping, setMapping] = useState<ColumnMapping>(preset?.mapping ?? {})
  const [submitted, setSubmitted] = useState(false)

  // colunas marcadas, na ordem da planilha; as novas ganham a sugestão pelo título
  const chosenColumns = columns.filter((col) => selected.includes(col.key))
  function changeSelected(next: string[]) {
    setSelected(next)
    setMapping((prev) => suggestMapping(columns.filter((col) => next.includes(col.key) && !selected.includes(col.key)), prev))
  }

  const stageOptions = PRESET_STAGES.filter((x) => stages.includes(x) || x === preset?.stage)

  const taken = otherNames.some((n) => plain(n) === plain(name))
  const nameError = !name.trim() ? t.clientes.required : taken ? c.presetNameTaken : undefined
  const columnsError = selected.length === 0 ? c.presetNoColumns : undefined
  const stageError = stage === NO_STAGE ? s.stageRequired : undefined

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || columnsError || stage === NO_STAGE) return
    // só o que é das colunas marcadas
    const kept = Object.fromEntries(Object.entries(mapping).filter(([key]) => selected.includes(key)))
    onSave({ id: preset?.id ?? crypto.randomUUID(), name: name.trim(), columns: selected, stage, mapping: kept })
  }

  const title = readOnly ? c.presetViewTitle : preset ? c.presetEditTitle : c.presetCreateTitle

  return (
    <DialogContent title={title} description={c.presetDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <Field
          label={c.presetName}
          placeholder={c.presetNamePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={submitted ? nameError : undefined}
          disabled={readOnly}
          required={!readOnly}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">
            {s.stage}
            {!readOnly && <span className="ml-0.5 text-danger">*</span>}
          </span>
          <Select<ProcessingStage | typeof NO_STAGE>
            label={s.stage}
            value={stage}
            onChange={setStage}
            options={[{ value: NO_STAGE, label: s.stageMissing }, ...stageOptions.map((x) => ({ value: x, label: t.lotes.stages[x] }))]}
            disabled={readOnly}
            className="w-full sm:w-72"
          />
          {submitted && stageError && (
            <p role="alert" className="text-xs text-danger-ink">
              {stageError}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">
            {c.presetColumns}
            {!readOnly && <span className="ml-0.5 text-danger">*</span>}
          </span>
          <CheckList
            searchLabel={c.searchColumn}
            items={columns.map((col) => ({
              id: col.key,
              badge: col.key,
              label: col.title,
              description: col.groups.length > 0 ? col.groups.join(' › ') : undefined,
            }))}
            value={selected}
            onChange={changeSelected}
            disabled={readOnly}
          />
          {submitted && columnsError && (
            <p role="alert" className="text-xs text-danger-ink">
              {columnsError}
            </p>
          )}
        </div>
        <section className="flex flex-col gap-2" aria-labelledby="preset-mapping-title">
          <div>
            <h3 id="preset-mapping-title" className="text-sm font-medium text-ink">
              {s.mapTitle}
            </h3>
            <p className="text-xs text-subtle">{s.mapHintPreset}</p>
          </div>
          <MappingEditor columns={chosenColumns} mapping={mapping} onChange={setMapping} empty={s.mapEmpty} disabled={readOnly} />
        </section>
        <DialogFooter>
          {readOnly ? (
            <DialogClose asChild>
              <Button variant="secondary">{t.versions.close}</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="secondary">{t.common.cancel}</Button>
              </DialogClose>
              <Button type="submit">{c.presetApply}</Button>
            </>
          )}
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
