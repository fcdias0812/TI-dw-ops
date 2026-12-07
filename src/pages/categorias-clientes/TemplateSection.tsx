import { RefreshCw } from 'lucide-react'
import { useMemo } from 'react'
import { Alert } from '../../components/ui/Alert'
import { FileCard, FileDrop, FilePickButton } from '../../components/ui/FileDrop'
import { Select } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import type { CategoryTemplate } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { candidateHeaderRows, MAX_XLSX_BYTES, sheetColumns, type WorkbookMap } from '../../lib/xlsx-map'

type SheetRow = CategoryTemplate['sheets'][number]

const ACCEPT = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface TemplateSectionProps {
  /** Id do título da seção (aria-labelledby). */
  id: string
  title: string
  hint: string
  template: CategoryTemplate | undefined
  /** Modelo aberto (null = o arquivo guardado não abre; não dá para trocar aba nem linha). */
  workbook: WorkbookMap | null
  reading: boolean
  fileError?: string
  readOnly?: boolean
  onFile: (file: File) => void
  onSheet: (sheetName: string) => void
  onHeaderRow: (row: number) => void
}

/**
 * Modelo da planilha: importar (ou trocar) o arquivo, ver as abas e escolher a aba
 * de trabalho e a linha dos títulos. Usado nas categorias de clientes e na planilha do Estoque.
 */
export function TemplateSection({
  id,
  title,
  hint,
  template,
  workbook,
  reading,
  fileError,
  readOnly,
  onFile,
  onSheet,
  onHeaderRow,
}: TemplateSectionProps) {
  const { t, formatNumber, formatDateTime } = useI18n()
  const c = t.categoriasClientes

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

  return (
    <section className="flex flex-col gap-3" aria-labelledby={id}>
      <div>
        <h3 id={id} className="text-sm font-semibold text-ink">
          {title}
        </h3>
        <p className="text-xs text-subtle">{hint}</p>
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
              <FilePickButton accept={ACCEPT} onFile={onFile} disabled={reading} icon={<RefreshCw className="size-4" aria-hidden />}>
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
          accept={ACCEPT}
          onFile={onFile}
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
                onChange={onSheet}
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
                onChange={(v) => onHeaderRow(Number(v))}
                options={rowOptions.length > 0 ? rowOptions : [{ value: String(template.headerRow), label: String(template.headerRow) }]}
                disabled={readOnly || !workbook}
                className="w-full"
              />
            </div>
          </div>
          <p className="text-sm text-muted">{fill(c.columnsFound, { count: formatNumber(template.columns.length) })}</p>
          {!workbook && <Alert tone="warning">{c.fileReopenFailed}</Alert>}
        </>
      )}
    </section>
  )
}
