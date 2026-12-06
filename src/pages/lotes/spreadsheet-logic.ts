import { SHEET_FIELD_HINTS, SHEET_FIELDS, type SheetField } from '../../config/devices'
import type { LoteSheetRow, LoteSpreadsheet } from '../../data/lotes-context'
import { colIndex, readWorkbook, sheetColumns, sheetRecords, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'

/** Títulos que indicam a coluna do tipo de dispositivo. */
const TYPE_HINT = /categ|tipo|type|device|dispositivo|equipamento|item|produto|product|descri/i

/** Escolhas do mapeamento (o resto sai da planilha). */
export interface SheetChoice {
  sheet: string
  headerRow: number
  typeColumn: string
  columns: Partial<Record<SheetField, string>>
}

/** Sugere a coluna do tipo e a de cada informação pelo título (cada coluna serve para uma só). */
export function suggestColumns(columns: { key: string; title: string }[]) {
  const typeColumn = columns.find((c) => TYPE_HINT.test(c.title))?.key ?? columns[0]?.key ?? ''
  const used = new Set([typeColumn])
  const mapped: Partial<Record<SheetField, string>> = {}
  for (const field of SHEET_FIELDS) {
    const match = columns.find((c) => !used.has(c.key) && SHEET_FIELD_HINTS[field].test(c.title))
    if (match) {
      mapped[field] = match.key
      used.add(match.key)
    }
  }
  return { typeColumn, columns: mapped }
}

/** Aba sugerida para a lista: a que tem mais linhas com conteúdo. */
function suggestSheet(workbook: WorkbookMap) {
  return [...workbook.sheets].sort((a, b) => b.rows - a.rows)[0]
}

/** Escolhas iniciais ao trocar de aba (ou ao importar). */
export function choiceForSheet(workbook: WorkbookMap, sheetName: string, headerRow?: number): SheetChoice {
  const sheet = workbook.sheets.find((s) => s.name === sheetName)
  const row = headerRow ?? sheet?.headerRow ?? 1
  const cols = sheet ? sheetColumns(sheet, row) : []
  return { sheet: sheetName, headerRow: row, ...suggestColumns(cols) }
}

/** Lê o arquivo escolhido. Lança XlsxError se não for uma planilha .xlsx válida. */
export async function importClientFile(file: File) {
  if (!/\.xlsx$/i.test(file.name)) throw new XlsxError('invalid')
  const workbook = readWorkbook(new Uint8Array(await file.arrayBuffer()))
  const sheet = suggestSheet(workbook)
  return { workbook, choice: choiceForSheet(workbook, sheet.name) }
}

/** Lista de dispositivos da aba, só com o tipo e as informações mapeadas. */
export function readRows(workbook: WorkbookMap, choice: SheetChoice): LoteSheetRow[] {
  const sheet = workbook.sheets.find((s) => s.name === choice.sheet)
  if (!sheet || !choice.typeColumn) return []
  const typeIndex = colIndex(choice.typeColumn)
  const fieldIndex = SHEET_FIELDS.flatMap((f) => (choice.columns[f] ? [[f, colIndex(choice.columns[f]!)] as const] : []))
  const rows: LoteSheetRow[] = []
  for (const { values } of sheetRecords(sheet, choice.headerRow)) {
    const row: LoteSheetRow = { type: values.get(typeIndex) ?? '' }
    for (const [f, index] of fieldIndex) {
      const v = values.get(index)
      if (v) row[f] = v
    }
    // linha sem tipo e sem nenhuma informação mapeada não é dispositivo (ex.: total no rodapé)
    if (row.type || fieldIndex.some(([f]) => row[f])) rows.push(row)
  }
  return rows
}

/** Monta a planilha do lote com as escolhas atuais (mantém os tipos marcados que ainda existem). */
export function buildSpreadsheet(
  file: { fileName: string; fileSize: number; importedAt: string },
  workbook: WorkbookMap,
  choice: SheetChoice,
  receiveTypes: string[],
): LoteSpreadsheet {
  const sheet = workbook.sheets.find((s) => s.name === choice.sheet)
  return {
    ...file,
    sheet: choice.sheet,
    headerRow: choice.headerRow,
    sheetColumns: sheet ? sheetColumns(sheet, choice.headerRow).map(({ key, title }) => ({ key, title })) : [],
    typeColumn: choice.typeColumn,
    columns: choice.columns,
    rows: readRows(workbook, choice),
    receiveTypes,
  }
}
