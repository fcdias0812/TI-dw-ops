import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CheckList } from '../../components/ui/CheckList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { suggestMapping, type ColumnMapping } from '../../config/sheets'
import { useClientes, type CategoryTemplate } from '../../data/clientes-context'
import { nameIn, useDevices } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { MAX_XLSX_BYTES, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'
import { MappingEditor } from './MappingEditor'
import { TemplateSection } from './TemplateSection'
import { columnsOf, importFile, reconcileMapping, reopen } from './template-logic'

interface StockSheetDialogProps {
  /** Cargo só com permissão Ver: mostra tudo sem deixar mudar. */
  readOnly?: boolean
  onDone: () => void
}

/**
 * Janela da planilha do Estoque (a mesma para todos os clientes): modelo, aba,
 * linha dos títulos, o que vai em cada coluna e as categorias de dispositivo que entram.
 */
export function StockSheetDialog({ readOnly = false, onDone }: StockSheetDialogProps) {
  const { t, lang, formatNumber } = useI18n()
  const { stockSheet, updateStockSheet } = useClientes()
  const { types } = useDevices()
  const c = t.categoriasClientes
  const s = t.sheets

  const [template, setTemplate] = useState<CategoryTemplate | undefined>(stockSheet.template)
  const [workbook, setWorkbook] = useState<WorkbookMap | null>(() => reopen(stockSheet.template))
  const [mapping, setMapping] = useState<ColumnMapping>(stockSheet.mapping)
  const [deviceTypes, setDeviceTypes] = useState<string[]>(stockSheet.deviceTypes)
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState<string>()
  const [submitted, setSubmitted] = useState(false)
  const [storageFull, setStorageFull] = useState(false)

  const fileErrors: Record<XlsxError['code'], string> = {
    invalid: c.fileInvalid,
    tooBig: fill(c.fileTooBig, { size: `${formatNumber(MAX_XLSX_BYTES / 1024 / 1024)} MB` }),
    empty: c.fileEmpty,
  }

  /** Troca as colunas (nova planilha, aba ou linha): o que já estava escolhido segue a coluna; as novas ganham sugestão. */
  function applyColumns(next: CategoryTemplate) {
    setMapping((prev) => suggestMapping(next.columns, reconcileMapping(prev, template?.columns ?? [], next.columns)))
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
    const headerRow = workbook.sheets.find((x) => x.name === sheetName)?.headerRow ?? 1
    applyColumns({ ...template, workSheet: sheetName, headerRow, columns: columnsOf(workbook, sheetName, headerRow) })
  }

  function changeHeaderRow(row: number) {
    if (!template || !workbook) return
    applyColumns({ ...template, headerRow: row, columns: columnsOf(workbook, template.workSheet, row) })
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setStorageFull(false)
    if (deviceTypes.length === 0) return
    const keys = new Set(template?.columns.map((col) => col.key) ?? [])
    const kept = Object.fromEntries(Object.entries(mapping).filter(([key]) => keys.has(key)))
    const result = updateStockSheet({ template, mapping: kept, deviceTypes })
    if (!result.ok) {
      if (result.error === 'storageFull') setStorageFull(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={s.stockEditTitle} description={s.stockEditDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
        <TemplateSection
          id="stock-template-title"
          title={c.templateTitle}
          hint={s.stockDescription}
          template={template}
          workbook={workbook}
          reading={reading}
          fileError={fileError}
          readOnly={readOnly}
          onFile={handleFile}
          onSheet={changeSheet}
          onHeaderRow={changeHeaderRow}
        />

        <section className="flex flex-col gap-2" aria-labelledby="stock-types-title">
          <div>
            <h3 id="stock-types-title" className="text-sm font-semibold text-ink">
              {s.stockTypes}
              {!readOnly && <span className="ml-0.5 text-danger">*</span>}
            </h3>
            <p className="text-xs text-subtle">{s.stockTypesHint}</p>
          </div>
          <CheckList
            searchLabel={t.dispositivos.searchTypes}
            items={types.map((x) => ({ id: x.id, label: nameIn(x.name, lang) }))}
            value={deviceTypes}
            onChange={setDeviceTypes}
            disabled={readOnly}
          />
          {submitted && deviceTypes.length === 0 && (
            <p role="alert" className="text-xs text-danger-ink">
              {s.stockTypesEmpty}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="stock-mapping-title">
          <div>
            <h3 id="stock-mapping-title" className="text-sm font-semibold text-ink">
              {s.mapTitle}
            </h3>
            <p className="text-xs text-subtle">{s.mapHint}</p>
          </div>
          <MappingEditor
            columns={template?.columns ?? []}
            mapping={mapping}
            onChange={setMapping}
            empty={s.stockNoTemplate}
            disabled={readOnly}
          />
        </section>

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
  )
}
