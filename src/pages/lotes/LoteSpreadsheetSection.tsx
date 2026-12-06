import { RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CheckList } from '../../components/ui/CheckList'
import { DetailList } from '../../components/ui/DetailList'
import { FileCard, FileDrop, FilePickButton } from '../../components/ui/FileDrop'
import { Select } from '../../components/ui/Select'
import { SHEET_FIELDS, type SheetField } from '../../config/devices'
import { normType, sheetTypes } from '../../data/device-lookup'
import type { LoteSpreadsheet } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { candidateHeaderRows, MAX_XLSX_BYTES, sheetColumns, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'
import { buildSpreadsheet, choiceForSheet, importClientFile, type SheetChoice } from './spreadsheet-logic'

const NONE = '__none__'
const accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface LoteSpreadsheetSectionProps {
  value: LoteSpreadsheet | undefined
  onChange: (value: LoteSpreadsheet | undefined) => void
  /** Já tentou salvar: mostra o que falta. */
  submitted: boolean
}

/** Rótulo visível em cima de uma seleção. */
function Labeled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-ink" aria-hidden>
        {label}
      </span>
      {children}
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </div>
  )
}

/**
 * Planilha do cliente no lote (opcional): importa, escolhe a aba da lista de
 * dispositivos, a coluna do tipo e a de cada informação (sugeridas pelo
 * título), e marca os tipos que serão recebidos. Só a lista já lida fica
 * guardada; para mudar a aba ou as colunas depois, importa de novo.
 */
export function LoteSpreadsheetSection({ value, onChange, submitted }: LoteSpreadsheetSectionProps) {
  const { t, formatNumber, formatDateTime } = useI18n()
  const l = t.lotes
  const c = t.categoriasClientes
  const f = t.devices.fields
  const [workbook, setWorkbook] = useState<WorkbookMap | null>(null)
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState<string>()

  const fileErrors: Record<XlsxError['code'], string> = {
    invalid: c.fileInvalid,
    tooBig: fill(c.fileTooBig, { size: `${formatNumber(MAX_XLSX_BYTES / 1024 / 1024)} MB` }),
    empty: c.fileEmpty,
  }

  const types = useMemo(() => sheetTypes(value?.rows ?? []), [value?.rows])

  /** Aplica novas escolhas: relê a lista e mantém só os tipos marcados que ainda existem. */
  function apply(choice: SheetChoice) {
    if (!workbook || !value) return
    const next = buildSpreadsheet(value, workbook, choice, [])
    const keys = new Set(sheetTypes(next.rows).map((x) => normType(x.type)))
    next.receiveTypes = (value?.receiveTypes ?? []).filter((x) => keys.has(normType(x)))
    onChange(next)
  }

  async function handleFile(file: File) {
    setFileError(undefined)
    setReading(true)
    try {
      const imported = await importClientFile(file)
      setWorkbook(imported.workbook)
      const meta = { fileName: file.name, fileSize: file.size, importedAt: new Date().toISOString() }
      onChange(buildSpreadsheet(meta, imported.workbook, imported.choice, []))
    } catch (e) {
      setFileError(fileErrors[e instanceof XlsxError ? e.code : 'invalid'])
    } finally {
      setReading(false)
    }
  }

  function remove() {
    setWorkbook(null)
    setFileError(undefined)
    onChange(undefined)
  }

  const choice: SheetChoice | null = value
    ? { sheet: value.sheet, headerRow: value.headerRow, typeColumn: value.typeColumn, columns: value.columns }
    : null
  const workSheet = workbook?.sheets.find((s) => s.name === value?.sheet)
  const columnLabel = (key: string) => {
    const col = value?.sheetColumns.find((x) => x.key === key)
    return col ? fill(l.columnOption, { key: col.key, title: col.title }) : key
  }
  const columnOptions = (value?.sheetColumns ?? []).map((x) => ({ value: x.key, label: columnLabel(x.key) }))
  const sheetOptions = (workbook?.sheets ?? []).filter((s) => s.rows > 0).map((s) => ({ value: s.name, label: s.name }))
  const rowOptions = workSheet
    ? candidateHeaderRows(workSheet).map((r) => ({
        value: String(r),
        label: fill(c.rowOption, { row: String(r), count: formatNumber(sheetColumns(workSheet, r).length) }),
      }))
    : []

  function setField(field: SheetField, key: string) {
    if (!choice) return
    const columns = { ...choice.columns }
    if (key === NONE) delete columns[field]
    else columns[field] = key
    apply({ ...choice, columns })
  }

  const typeItems = types.map((x) => ({
    id: normType(x.type),
    label: x.type || l.emptyType,
    description: x.count === 1 ? l.typeCountOne : fill(l.typeCount, { count: formatNumber(x.count) }),
  }))
  const selectedIds = (value?.receiveTypes ?? []).map(normType)

  return (
    <section className="flex flex-col gap-3" aria-labelledby="lote-sheet-title">
      <div>
        <h3 id="lote-sheet-title" className="text-sm font-semibold text-ink">
          {l.spreadsheetTitle}
        </h3>
        <p className="text-xs text-subtle">{l.spreadsheetHint}</p>
      </div>

      {!value ? (
        <FileDrop
          label={l.importSpreadsheet}
          hint={fill(c.importHint, { size: `${formatNumber(MAX_XLSX_BYTES / 1024 / 1024)} MB` })}
          accept={accept}
          onFile={handleFile}
          busy={reading ? c.fileReading : undefined}
          error={fileError}
        />
      ) : (
        <>
          <FileCard
            name={value.fileName}
            meta={fill(c.fileMeta, {
              size: `${formatNumber(Math.max(1, Math.round(value.fileSize / 1024)))} KB`,
              date: formatDateTime(new Date(value.importedAt)),
            })}
            actions={
              <>
                <FilePickButton accept={accept} onFile={handleFile} disabled={reading} icon={<RefreshCw className="size-4" aria-hidden />}>
                  {reading ? c.fileReading : l.replaceSpreadsheet}
                </FilePickButton>
                <Button variant="secondary" size="sm" icon={<Trash2 className="size-4" aria-hidden />} onClick={remove} disabled={reading}>
                  {l.removeSpreadsheet}
                </Button>
              </>
            }
          />
          {fileError && <Alert tone="danger">{fileError}</Alert>}

          {workbook && choice ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Labeled label={l.listSheet}>
                  <Select
                    label={l.listSheet}
                    value={choice.sheet}
                    onChange={(s) => apply(choiceForSheet(workbook, s))}
                    options={sheetOptions}
                    className="w-full"
                  />
                </Labeled>
                <Labeled label={c.headerRow}>
                  <Select
                    label={c.headerRow}
                    value={String(choice.headerRow)}
                    onChange={(r) => apply(choiceForSheet(workbook, choice.sheet, Number(r)))}
                    options={rowOptions.length > 0 ? rowOptions : [{ value: String(choice.headerRow), label: String(choice.headerRow) }]}
                    className="w-full"
                  />
                </Labeled>
              </div>
              {columnOptions.length === 0 ? (
                <Alert tone="warning">{l.noColumns}</Alert>
              ) : (
                <>
                  <Labeled label={l.typeColumn} hint={l.typeColumnHint}>
                    <Select
                      label={l.typeColumn}
                      value={choice.typeColumn}
                      onChange={(key) => apply({ ...choice, typeColumn: key })}
                      options={columnOptions}
                      className="w-full"
                    />
                  </Labeled>
                  <div>
                    <p className="text-sm font-medium text-ink">{l.mapTitle}</p>
                    <p className="text-xs text-subtle">{l.mapHint}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {SHEET_FIELDS.map((field) => (
                      <Labeled key={field} label={f[field]}>
                        <Select
                          label={f[field]}
                          value={choice.columns[field] ?? NONE}
                          onChange={(key) => setField(field, key)}
                          options={[{ value: NONE, label: l.noColumn }, ...columnOptions]}
                          className="w-full"
                        />
                      </Labeled>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <DetailList
                items={[
                  { label: l.listSheet, value: fill(l.sheetAndRow, { sheet: value.sheet, row: String(value.headerRow) }) },
                  { label: l.typeColumn, value: columnLabel(value.typeColumn) },
                  ...SHEET_FIELDS.map((field) => ({
                    label: f[field],
                    value: value.columns[field] ? columnLabel(value.columns[field]) : l.noColumn,
                  })),
                ]}
              />
              <p className="text-xs text-subtle">{l.reimportToChange}</p>
            </>
          )}

          <p className="text-sm text-muted">{fill(l.rowsFound, { count: formatNumber(value.rows.length) })}</p>
          {value.rows.length === 0 ? (
            <Alert tone={submitted ? 'danger' : 'warning'}>{l.noRows}</Alert>
          ) : (
            <div className="flex flex-col gap-2">
              <div>
                <p className="text-sm font-medium text-ink">
                  {l.receiveTitle}
                  <span className="ml-0.5 text-danger">*</span>
                </p>
                <p className="text-xs text-subtle">{l.receiveHint}</p>
              </div>
              <CheckList
                searchLabel={l.receiveSearch}
                items={typeItems}
                value={selectedIds}
                onChange={(ids) => {
                  const chosen = new Set(ids)
                  onChange({ ...value, receiveTypes: types.filter((x) => chosen.has(normType(x.type))).map((x) => x.type) })
                }}
              />
              {submitted && value.receiveTypes.length === 0 && <p className="text-xs text-danger-ink">{l.noReceiveTypes}</p>}
            </div>
          )}
        </>
      )}
    </section>
  )
}
