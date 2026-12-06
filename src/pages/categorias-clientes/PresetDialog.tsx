import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { CheckList } from '../../components/ui/CheckList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import type { CategoryPreset, TemplateColumn } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

interface PresetDialogProps {
  /** Sem pré-set = novo. */
  preset?: CategoryPreset
  columns: TemplateColumn[]
  /** Nomes dos outros pré-sets da categoria (o nome não pode repetir). */
  otherNames: string[]
  readOnly?: boolean
  onSave: (preset: CategoryPreset) => void
}

/** Janela do pré-set: nome e as colunas da planilha que ele usa (dentro de <Dialog>). */
export function PresetDialog({ preset, columns, otherNames, readOnly, onSave }: PresetDialogProps) {
  const { t } = useI18n()
  const c = t.categoriasClientes
  const [name, setName] = useState(preset?.name ?? '')
  const [selected, setSelected] = useState<string[]>(preset?.columns ?? [])
  const [submitted, setSubmitted] = useState(false)

  const taken = otherNames.some((n) => plain(n) === plain(name))
  const nameError = !name.trim() ? t.clientes.required : taken ? c.presetNameTaken : undefined
  const columnsError = selected.length === 0 ? c.presetNoColumns : undefined

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || columnsError) return
    onSave({ id: preset?.id ?? crypto.randomUUID(), name: name.trim(), columns: selected })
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
            onChange={setSelected}
            disabled={readOnly}
          />
          {submitted && columnsError && (
            <p role="alert" className="text-xs text-danger-ink">
              {columnsError}
            </p>
          )}
        </div>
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
