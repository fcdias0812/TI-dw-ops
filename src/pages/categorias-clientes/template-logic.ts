import type { ColumnMapping } from '../../config/sheets'
import type { CategoryPreset, CategoryTemplate, TemplateColumn } from '../../data/clientes-context'
import type { Dictionary } from '../../i18n/locales/pt-BR'
import { fill } from '../../lib/fill'
import { fromBase64, readWorkbook, sheetColumns, toBase64, XlsxError, type WorkbookMap } from '../../lib/xlsx-map'

/** Mesma coluna em outra planilha/linha: mesmos textos de grupo e mesmo título. */
const signature = (c: TemplateColumn) => [...c.groups, c.title].join(' › ').toLowerCase()

/** Para cada coluna: qual repetição ela é do mesmo título (0 = primeira, 1 = segunda "Serial"…). */
function occurrences(columns: TemplateColumn[]) {
  const seen = new Map<string, number>()
  return new Map(
    columns.map((c) => {
      const sig = signature(c)
      const n = seen.get(sig) ?? 0
      seen.set(sig, n + 1)
      return [c.key, { sig, n }] as const
    }),
  )
}

/**
 * Ao trocar a planilha, a aba ou a linha dos títulos, as colunas dos pré-sets
 * são procuradas de novo pelo título (e grupos). Títulos repetidos casam pela
 * ordem em que aparecem (a 2ª "Serial" continua sendo a 2ª). As que não existem
 * mais saem do pré-set; `lost` diz quantas saíram.
 */
export function reconcilePresets(presets: CategoryPreset[], before: TemplateColumn[], after: TemplateColumn[]) {
  const matchOf = keyMatcher(before, after)
  let lost = 0
  const next = presets.map((p) => {
    const columns: string[] = []
    for (const key of p.columns) {
      const match = matchOf(key)
      if (match && !columns.includes(match)) columns.push(match)
      else lost++
    }
    // mantém a ordem das colunas na planilha
    const order = new Map(after.map((c, i) => [c.key, i]))
    columns.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
    return { ...p, columns, ...(p.mapping ? { mapping: reconcileMapping(p.mapping, before, after) } : {}) }
  })
  return { presets: next, lost }
}

/** Letra antiga → letra nova da mesma coluna (pelo título e grupos; repetidos pela ordem). */
function keyMatcher(before: TemplateColumn[], after: TemplateColumn[]) {
  const oldOcc = occurrences(before)
  const newByOcc = new Map(Array.from(occurrences(after), ([key, o]) => [`${o.n}|${o.sig}`, key]))
  return (key: string) => {
    const o = oldOcc.get(key)
    return o ? newByOcc.get(`${o.n}|${o.sig}`) : undefined
  }
}

/** O que vai em cada coluna, seguindo as colunas para as letras novas; as que sumiram saem. */
export function reconcileMapping(mapping: ColumnMapping, before: TemplateColumn[], after: TemplateColumn[]): ColumnMapping {
  const matchOf = keyMatcher(before, after)
  const next: ColumnMapping = {}
  for (const [key, source] of Object.entries(mapping)) {
    const match = matchOf(key)
    if (match && !next[match]) next[match] = source
  }
  return next
}

/** Colunas da aba e linha escolhidas. */
export function columnsOf(workbook: WorkbookMap, sheetName: string, headerRow: number): TemplateColumn[] {
  const sheet = workbook.sheets.find((s) => s.name === sheetName)
  return sheet ? sheetColumns(sheet, headerRow) : []
}

/** Lê o modelo guardado (para trocar aba/linha). null = arquivo guardado não abre. */
export function reopen(template: CategoryTemplate | undefined): WorkbookMap | null {
  if (!template) return null
  try {
    return readWorkbook(fromBase64(template.data))
  } catch {
    return null
  }
}

/** Importa um arquivo escolhido: lê, mapeia e já sugere a aba e a linha dos títulos. */
export async function importFile(file: File): Promise<{ template: CategoryTemplate; workbook: WorkbookMap }> {
  if (!/\.xlsx$/i.test(file.name)) throw new XlsxError('invalid')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const workbook = readWorkbook(bytes)
  const workSheet = workbook.suggestedSheet ?? workbook.sheets[0].name
  const headerRow = workbook.sheets.find((s) => s.name === workSheet)?.headerRow ?? 1
  return {
    workbook,
    template: {
      fileName: file.name,
      fileSize: file.size,
      importedAt: new Date().toISOString(),
      data: toBase64(bytes),
      sheets: workbook.sheets.map((s) => ({ name: s.name, hidden: s.hidden, rows: s.rows, columns: s.columns })),
      workSheet,
      headerRow,
      columns: columnsOf(workbook, workSheet, headerRow),
    },
  }
}

/** "1 coluna" / "4 colunas", no idioma atual. */
export function columnsCountLabel(count: number, c: Dictionary['categoriasClientes'], formatNumber: (n: number) => string) {
  return count === 1 ? c.presetColumnsOne : fill(c.presetColumnsCount, { count: formatNumber(count) })
}
