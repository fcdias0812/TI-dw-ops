import { zipSync } from 'fflate'

/**
 * Planilha .xlsx nova, com uma aba: a primeira linha (títulos) em negrito e presa no topo,
 * e uma linha por registro. Texto como texto (célula "inlineStr") e número como número.
 * Feita no navegador só com o fflate (sem o pacote xlsx do npm).
 */

export type XlsxCell = string | number

const encoder = new TextEncoder()
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const NS_PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'

/** Texto seguro dentro do XML (sem caracteres de controle, que o Excel recusa). */
function esc(s: string) {
  // tira os caracteres de controle (menos tab e quebra de linha)
  const clean = Array.from(s)
    .filter((ch) => {
      const c = ch.codePointAt(0) ?? 0
      return c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 0xfffe && c !== 0xffff)
    })
    .join('')
  return clean
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Letra da coluna (0 → A, 26 → AA). */
function col(i: number) {
  let n = i + 1
  let s = ''
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

/** Nome de aba aceito pelo Excel (até 31 caracteres, sem : \ / ? * [ ]). */
function sheetName(name: string) {
  return name.replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 31) || 'Sheet1'
}

function cell(ref: string, v: XlsxCell, style: number) {
  const s = style ? ` s="${style}"` : ''
  if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${s}><v>${v}</v></c>`
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`
}

/** Monta o arquivo .xlsx (bytes) com os títulos e as linhas. */
export function buildXlsx(name: string, headers: string[], rows: XlsxCell[][]): Uint8Array {
  // largura de cada coluna pelo maior texto (limitada)
  const widths = headers.map((h, i) => {
    const longest = Math.max(h.length, ...rows.map((r) => String(r[i] ?? '').length))
    return Math.min(60, Math.max(8, longest + 2))
  })
  const all = [headers, ...rows]
  const sheetRows = all
    .map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => cell(`${col(ci)}${ri + 1}`, v, ri === 0 ? 1 : 0)).join('')}</row>`)
    .join('')
  const last = `${col(Math.max(0, headers.length - 1))}${all.length}`
  const sheet =
    `${XML_HEAD}<worksheet xmlns="${NS}" xmlns:r="${NS_REL}">` +
    `<dimension ref="A1:${last}"/>` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` +
    `<sheetData>${sheetRows}</sheetData>` +
    (rows.length > 0 ? `<autoFilter ref="A1:${last}"/>` : '') +
    `</worksheet>`

  const styles =
    `${XML_HEAD}<styleSheet xmlns="${NS}">` +
    `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
    `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`

  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': encoder.encode(
      `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        `</Types>`,
    ),
    '_rels/.rels': encoder.encode(
      `${XML_HEAD}<Relationships xmlns="${NS_PKG}">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`,
    ),
    'xl/workbook.xml': encoder.encode(
      `${XML_HEAD}<workbook xmlns="${NS}" xmlns:r="${NS_REL}">` +
        `<sheets><sheet name="${esc(sheetName(name))}" sheetId="1" r:id="rId1"/></sheets>` +
        (rows.length > 0
          ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${esc(sheetName(name)).replace(/'/g, "''")}'!$A$1:$${col(headers.length - 1)}$${all.length}</definedName></definedNames>`
          : '') +
        `</workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': encoder.encode(
      `${XML_HEAD}<Relationships xmlns="${NS_PKG}">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`,
    ),
    'xl/worksheets/sheet1.xml': encoder.encode(sheet),
    'xl/styles.xml': encoder.encode(styles),
  }
  return zipSync(files)
}
