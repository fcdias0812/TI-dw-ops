import { Plus, RefreshCw, Table2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { FileCard, FileDrop, FilePickButton } from '../../components/ui/FileDrop'
import { Select } from '../../components/ui/Select'
import { StagePicker } from '../../components/ui/StagePicker'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { StepList } from '../../components/ui/StepList'
import { Table, type Column } from '../../components/ui/Table'
import type { ProcessingStage } from '../../config/processing'
import { categoryStages, useClientes, type CategoryPreset, type CategoryTemplate, type ClientCategory } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { candidateHeaderRows, MAX_XLSX_BYTES, sheetColumns, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'
import { stagePickerItems } from '../lotes/stage-items'
import { PresetDialog } from './PresetDialog'
import { PresetMatrixDialog } from './PresetMatrixDialog'
import { columnsCountLabel, columnsOf, importFile, reconcilePresets, reopen } from './template-logic'

type SheetRow = CategoryTemplate['sheets'][number]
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
  const { t, formatNumber, formatDateTime } = useI18n()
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
  const workSheet = workbook?.sheets.find((s) => s.name === template?.workSheet)
  const sheetOptions = (template?.sheets ?? []).filter((s) => s.rows > 0).map((s) => ({ value: s.name, label: s.name }))
  const rowOptions = useMemo(
    () =>
      workSheet
        ? candidateHeaderRows(workSheet).map((r) => ({
            value: String(r),
            label: fill(c.rowOption, { row: String(r), count: formatNumber(sheetColumns(workSheet, r).length) }),
          }))
        : [],
    [workSheet, c.rowOption, formatNumber],
  )

  const sheetColumnsDef: Column<SheetRow>[] = [
    {
      key: 'name',
      header: c.colSheet,
      kind: 'text',
      render: (s) => <span className="font-medium whitespace-nowrap">{s.name}</span>,
    },
    { key: 'rows', header: c.colRows, kind: 'number', render: (s) => formatNumber(s.rows) },
    { key: 'columns', header: c.colColumns, kind: 'number', render: (s) => formatNumber(s.columns) },
    {
      key: 'status',
      header: c.colUse,
      kind: 'status',
      render: (s) =>
        s.name === template?.workSheet ? (
          <StatusBadge tone="info" label={c.workSheetBadge} />
        ) : s.rows === 0 ? (
          <StatusBadge tone="neutral" label={c.emptySheet} />
        ) : s.hidden ? (
          <StatusBadge tone="neutral" label={c.hiddenSheet} />
        ) : null,
    },
  ]

  const accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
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
          <section className="flex flex-col gap-3" aria-labelledby="template-title">
            <div>
              <h3 id="template-title" className="text-sm font-semibold text-ink">
                {c.templateTitle}
              </h3>
              <p className="text-xs text-subtle">{c.templateHint}</p>
            </div>

            {template ? (
              <FileCard
                name={template.fileName}
                meta={fill(c.fileMeta, {
                  size: `${formatNumber(Math.max(1, Math.round(template.fileSize / 1024)))} KB`,
                  date: formatDateTime(new Date(template.importedAt)),
                })}
                actions={
                  !readOnly && (
                    <FilePickButton
                      accept={accept}
                      onFile={handleFile}
                      disabled={reading}
                      icon={<RefreshCw className="size-4" aria-hidden />}
                    >
                      {reading ? c.fileReading : c.replaceFile}
                    </FilePickButton>
                  )
                }
              />
            ) : readOnly ? (
              <p className="text-sm text-subtle">{c.noTemplate}</p>
            ) : null}

            {!readOnly && !template && (
              <FileDrop
                label={c.importFile}
                hint={fill(c.importHint, { size: `${formatNumber(MAX_XLSX_BYTES / 1024 / 1024)} MB` })}
                accept={accept}
                onFile={handleFile}
                busy={reading ? c.fileReading : undefined}
                error={fileError}
              />
            )}
            {template && fileError && <Alert tone="danger">{fileError}</Alert>}

            {template && (
              <>
                <Table columns={sheetColumnsDef} rows={template.sheets} rowKey={(s) => s.name} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-ink">{c.workSheet}</span>
                    <Select
                      label={c.workSheet}
                      value={template.workSheet}
                      onChange={changeSheet}
                      options={sheetOptions}
                      disabled={readOnly || !workbook}
                      className="w-full"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-ink">{c.headerRow}</span>
                    <Select
                      label={c.headerRow}
                      value={String(template.headerRow)}
                      onChange={(v) => changeHeaderRow(Number(v))}
                      options={rowOptions.length > 0 ? rowOptions : [{ value: String(template.headerRow), label: String(template.headerRow) }]}
                      disabled={readOnly || !workbook}
                      className="w-full"
                    />
                  </div>
                </div>
                <p className="text-sm text-muted">{fill(c.columnsFound, { count: formatNumber(columnsCount) })}</p>
                {!workbook && <Alert tone="warning">{c.fileReopenFailed}</Alert>}
              </>
            )}
          </section>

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
                description: columnsCountLabel(p.columns.length, c, formatNumber),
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
