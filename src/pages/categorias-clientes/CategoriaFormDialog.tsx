import { Plus, Table2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { StagePicker } from '../../components/ui/StagePicker'
import { StepList } from '../../components/ui/StepList'
import type { ProcessingStage } from '../../config/processing'
import { categoryStages, useClientes, type CategoryPreset, type CategoryTemplate, type ClientCategory } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { MAX_XLSX_BYTES, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'
import { stagePickerItems } from '../lotes/stage-items'
import { PresetDialog } from './PresetDialog'
import { PresetMatrixDialog } from './PresetMatrixDialog'
import { TemplateSection } from './TemplateSection'
import { columnsCountLabel, columnsOf, importFile, reconcilePresets, reopen } from './template-logic'

type PresetEditing = { kind: 'new' } | { kind: 'edit'; preset: CategoryPreset } | null

interface CategoriaFormDialogProps {
  category: ClientCategory
  /** Cargo só com permissão Ver: mostra tudo sem deixar mudar. */
  readOnly?: boolean
  onDone: () => void
}

/**
 * Janela "Editar categoria": nome, modelo da planilha (abas, aba de trabalho,
 * linha dos títulos) e os pré-sets em ordem de etapa. Tudo é salvo de uma vez.
 */
export function CategoriaFormDialog({ category, readOnly = false, onDone }: CategoriaFormDialogProps) {
  const { t, formatNumber } = useI18n()
  const { categoryLabel, updateCategory } = useClientes()
  const c = t.categoriasClientes

  const [name, setName] = useState(categoryLabel(category.id))
  const [template, setTemplate] = useState<CategoryTemplate | undefined>(category.template)
  const [presets, setPresets] = useState<CategoryPreset[]>(category.presets ?? [])
  const [stages, setStages] = useState<ProcessingStage[]>(() => categoryStages(category))
  const [workbook, setWorkbook] = useState<WorkbookMap | null>(() => reopen(category.template))
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState<string>()
  const [lost, setLost] = useState(0)
  const [editing, setEditing] = useState<PresetEditing>(null)
  const [showMatrix, setShowMatrix] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)
  const [storageFull, setStorageFull] = useState(false)

  const fileErrors: Record<XlsxError['code'], string> = {
    invalid: c.fileInvalid,
    tooBig: fill(c.fileTooBig, { size: `${formatNumber(MAX_XLSX_BYTES / 1024 / 1024)} MB` }),
    empty: c.fileEmpty,
  }

  /** Troca as colunas (nova planilha, aba ou linha) e ajusta os pré-sets. */
  function applyColumns(next: CategoryTemplate) {
    const result = reconcilePresets(presets, template?.columns ?? [], next.columns)
    setPresets(result.presets)
    setLost((n) => n + result.lost)
    setTemplate(next)
  }

  async function handleFile(file: File) {
    setFileError(undefined)
    setStorageFull(false)
    setReading(true)
    try {
      const imported = await importFile(file)
      setWorkbook(imported.workbook)
      applyColumns(imported.template)
    } catch (e) {
      setFileError(fileErrors[e instanceof XlsxError ? e.code : 'invalid'])
    } finally {
      setReading(false)
    }
  }

  function changeSheet(sheetName: string) {
    if (!template || !workbook) return
    const headerRow = workbook.sheets.find((s) => s.name === sheetName)?.headerRow ?? 1
    applyColumns({ ...template, workSheet: sheetName, headerRow, columns: columnsOf(workbook, sheetName, headerRow) })
  }

  function changeHeaderRow(row: number) {
    if (!template || !workbook) return
    applyColumns({ ...template, headerRow: row, columns: columnsOf(workbook, template.workSheet, row) })
  }

  function movePreset(id: string, direction: -1 | 1) {
    setPresets((prev) => {
      const i = prev.findIndex((p) => p.id === id)
      const j = i + direction
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  function savePreset(preset: CategoryPreset) {
    setPresets((prev) => (prev.some((p) => p.id === preset.id) ? prev.map((p) => (p.id === preset.id ? preset : p)) : [...prev, preset]))
    setEditing(null)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    setStorageFull(false)
    if (!name.trim() || emptyPresets.length > 0) return
    const result = updateCategory(category.id, { name, template, presets, stages })
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      if (result.error === 'storageFull') setStorageFull(true)
      return
    }
    onDone()
  }

  // pré-set que ficou sem colunas (ex.: depois de trocar a linha dos títulos) não pode ser salvo
  const emptyPresets = presets.filter((p) => p.columns.length === 0)
  const columnsCount = template?.columns.length ?? 0

  return (
    <>
      <DialogContent title={readOnly ? c.viewTitle : c.editTitle} description={c.editDescription} closeLabel={t.versions.close}>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
          <Field
            label={c.name}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameTaken(false)
            }}
            error={nameTaken ? c.nameTaken : submitted && !name.trim() ? t.clientes.required : undefined}
            disabled={readOnly}
            required={!readOnly}
          />

          {/* ETAPAS PADRÃO DOS LOTES */}
          <StagePicker<ProcessingStage>
            label={c.stagesTitle}
            hint={c.stagesHint}
            items={stagePickerItems(t)}
            value={stages}
            onChange={setStages}
            disabled={readOnly}
          />

          {/* MODELO DA PLANILHA */}
          <TemplateSection
            id="template-title"
            title={c.templateTitle}
            hint={c.templateHint}
            template={template}
            workbook={workbook}
            reading={reading}
            fileError={fileError}
            readOnly={readOnly}
            onFile={handleFile}
            onSheet={changeSheet}
            onHeaderRow={changeHeaderRow}
          />

          {/* PRÉ-SETS (ETAPAS) */}
          <section className="flex flex-col gap-3" aria-labelledby="presets-title">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 id="presets-title" className="text-sm font-semibold text-ink">
                  {c.presetsTitle}
                </h3>
                <p className="text-xs text-subtle">{c.presetsHint}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Table2 className="size-4" aria-hidden />}
                  disabled={!template || columnsCount === 0 || presets.length === 0}
                  onClick={() => setShowMatrix(true)}
                >
                  {c.viewMatrix}
                </Button>
                {!readOnly && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Plus className="size-4" aria-hidden />}
                    disabled={!template || columnsCount === 0}
                    onClick={() => setEditing({ kind: 'new' })}
                  >
                    {c.newPreset}
                  </Button>
                )}
              </div>
            </div>
            {lost > 0 && <Alert tone="warning">{fill(c.columnsLost, { count: formatNumber(lost) })}</Alert>}
            <StepList
              items={presets.map((p) => ({
                id: p.id,
                title: p.name,
                description: `${p.stage ? t.lotes.stages[p.stage] : t.sheets.stageMissing} · ${columnsCountLabel(p.columns.length, c, formatNumber)}`,
              }))}
              empty={template ? c.noPresets : c.noPresetsWithoutTemplate}
              readOnly={readOnly}
              onMove={movePreset}
              onEdit={(id) => {
                const preset = presets.find((p) => p.id === id)
                if (preset) setEditing({ kind: 'edit', preset })
              }}
              onRemove={(id) => setPresets((prev) => prev.filter((p) => p.id !== id))}
            />
          </section>

          {submitted && emptyPresets.length > 0 && (
            <Alert tone="danger">{fill(c.presetsEmpty, { names: emptyPresets.map((p) => p.name).join(', ') })}</Alert>
          )}
          {storageFull && <Alert tone="danger">{c.storageFull}</Alert>}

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
                <Button type="submit" disabled={reading}>
                  {c.save}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <PresetDialog
            key={editing.kind === 'edit' ? editing.preset.id : 'new'}
            preset={editing.kind === 'edit' ? editing.preset : undefined}
            columns={template?.columns ?? []}
            otherNames={presets.filter((p) => editing.kind === 'new' || p.id !== editing.preset.id).map((p) => p.name)}
            stages={stages}
            readOnly={readOnly}
            onSave={savePreset}
          />
        )}
      </Dialog>

      <Dialog open={showMatrix} onOpenChange={setShowMatrix}>
        {showMatrix && template && <PresetMatrixDialog template={template} presets={presets} />}
      </Dialog>
    </>
  )
}
