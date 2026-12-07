import { unzipSync, zipSync } from 'fflate'
import { removeColumns } from './xlsx-columns'
import { colIndex, colLetter, sheetPathIn, XlsxError } from './xlsx-map'

/**
 * PROVISÓRIO (até o servidor em C#): preenche o próprio modelo .xlsx no navegador.
 * Abre o arquivo original, escreve os textos nas células da aba de trabalho, a
 * partir da linha logo abaixo dos títulos, e devolve o arquivo. O resto do modelo
 * (outras abas, formatação, larguras, comentários, validações) fica como estava.
 * Escreve só texto (célula "inlineStr"), sem fórmula.
 */

export interface FillRequest {
  sheetName: string
  /** Primeira linha de dados (a de baixo dos títulos). */
  startRow: number
  /** Colunas preenchidas pelo sistema (letras): o que houver nelas abaixo dos títulos é apagado antes. */
  columns: string[]
  /** Uma linha por equipamento: letra da coluna → texto. */
  rows: Record<string, string>[]
  /** Colunas (letras) que somem do arquivo depois de preencher, como "Excluir coluna" no Excel. */
  removeColumns?: string[]
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const XML_NS = 'http://www.w3.org/XML/1998/namespace'
const decoder = new TextDecoder('utf-8')
const encoder = new TextEncoder()

const refOf = (ref: string) => {
  const m = /^([A-Z]{1,3})(\d+)$/.exec(ref)
  return m ? { c: colIndex(m[1]), r: Number(m[2]) } : null
}

const childrenNamed = (el: Element, local: string) => Array.from(el.children).filter((c) => c.localName === local)

export function fillWorkbook(original: Uint8Array, req: FillRequest): Uint8Array {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(original)
  } catch {
    throw new XlsxError('invalid')
  }
  const path = sheetPathIn(files, req.sheetName)
  if (!path || !files[path]) throw new XlsxError('invalid')

  const doc = new DOMParser().parseFromString(decoder.decode(files[path]), 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) throw new XlsxError('invalid')
  const root = doc.documentElement
  const ns = root.namespaceURI
  const sheetData = childrenNamed(root, 'sheetData')[0]
  if (!sheetData) throw new XlsxError('invalid')

  const rowEls = new Map<number, Element>()
  for (const row of childrenNamed(sheetData, 'row')) {
    const r = Number(row.getAttribute('r'))
    if (r) rowEls.set(r, row)
  }
  const touched = new Set<Element>()
  let formulaRemoved = false

  /** Tira o valor da célula e deixa o estilo (cor, borda, formato). */
  function clearValue(cell: Element) {
    for (const child of Array.from(cell.children)) {
      if (child.localName === 'f') formulaRemoved = true
      if (child.localName === 'v' || child.localName === 'f' || child.localName === 'is') cell.removeChild(child)
    }
    cell.removeAttribute('t')
  }

  function rowEl(r: number) {
    const found = rowEls.get(r)
    if (found) return found
    const row = doc.createElementNS(ns, 'row')
    row.setAttribute('r', String(r))
    const after = [...rowEls.keys()].filter((x) => x > r).sort((a, b) => a - b)[0]
    sheetData.insertBefore(row, after ? rowEls.get(after)! : null)
    rowEls.set(r, row)
    return row
  }

  function cellEl(row: Element, c: number, r: number) {
    const ref = `${colLetter(c)}${r}`
    const cells = childrenNamed(row, 'c')
    const found = cells.find((x) => x.getAttribute('r') === ref)
    if (found) return found
    const cell = doc.createElementNS(ns, 'c')
    cell.setAttribute('r', ref)
    // mesmo estilo da primeira linha de dados do modelo, se ela tiver formatação nesta coluna
    const style = childrenNamed(rowEls.get(req.startRow) ?? row, 'c')
      .find((x) => x.getAttribute('r') === `${colLetter(c)}${req.startRow}`)
      ?.getAttribute('s')
    if (style) cell.setAttribute('s', style)
    const next = cells.find((x) => (refOf(x.getAttribute('r') ?? '')?.c ?? 0) > c)
    row.insertBefore(cell, next ?? null)
    return cell
  }

  // 1. apaga o que houver nas colunas do sistema abaixo dos títulos (ex.: linhas de exemplo)
  const cols = new Set(req.columns.map(colIndex))
  for (const [r, row] of rowEls) {
    if (r < req.startRow) continue
    for (const cell of childrenNamed(row, 'c')) {
      const pos = refOf(cell.getAttribute('r') ?? '')
      if (pos && cols.has(pos.c)) {
        clearValue(cell)
        touched.add(row)
      }
    }
  }

  // 2. escreve as linhas
  let maxRow = 0
  let maxCol = 0
  req.rows.forEach((values, i) => {
    const r = req.startRow + i
    for (const [letter, text] of Object.entries(values)) {
      if (!text) continue
      const c = colIndex(letter)
      const row = rowEl(r)
      const cell = cellEl(row, c, r)
      clearValue(cell)
      cell.setAttribute('t', 'inlineStr')
      const is = doc.createElementNS(ns, 'is')
      const t = doc.createElementNS(ns, 't')
      t.setAttributeNS(XML_NS, 'xml:space', 'preserve')
      t.textContent = text
      is.appendChild(t)
      cell.appendChild(is)
      touched.add(row)
      maxRow = Math.max(maxRow, r)
      maxCol = Math.max(maxCol, c)
    }
  })
  // "spans" é só uma dica de desempenho; com células novas pode ficar errada
  for (const row of touched) row.removeAttribute('spans')

  // 3. área usada da aba (dimension) cobre o que foi escrito
  const dimension = childrenNamed(root, 'dimension')[0]
  if (dimension && maxRow > 0) {
    const [start, end] = (dimension.getAttribute('ref') ?? 'A1').split(':')
    const e = refOf(end ?? start) ?? { c: 1, r: 1 }
    dimension.setAttribute('ref', `${start}:${colLetter(Math.max(e.c, maxCol))}${Math.max(e.r, maxRow)}`)
  }

  // 4. colunas que não entram nesta planilha (ex.: não marcadas no pré-set)
  if (req.removeColumns?.length) removeColumns(files, path, req.sheetName, doc, req.removeColumns)

  // alguns navegadores já devolvem a declaração do modelo; fica só uma
  const xml = new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, '')
  files[path] = encoder.encode(XML_HEAD + xml)

  // fórmula apagada: a lista de cálculo do Excel ficaria apontando para ela (ele recria sozinho)
  if ((formulaRemoved || req.removeColumns?.length) && files['xl/calcChain.xml']) {
    delete files['xl/calcChain.xml']
    const strip = (name: string, pattern: RegExp) => {
      if (files[name]) files[name] = encoder.encode(decoder.decode(files[name]).replace(pattern, ''))
    }
    strip('[Content_Types].xml', /<Override[^>]*calcChain\.xml"[^>]*\/>/g)
    strip('xl/_rels/workbook.xml.rels', /<Relationship[^>]*calcChain\.xml"[^>]*\/>/g)
  }

  // os dados mudaram: o Excel recalcula as fórmulas do modelo ao abrir (senão mostraria o resultado antigo)
  const book = files['xl/workbook.xml'] && decoder.decode(files['xl/workbook.xml'])
  if (book) {
    const calc = /<calcPr\b([^>]*?)\/?>/.exec(book)
    const next = calc
      ? calc[1].includes('fullCalcOnLoad')
        ? book
        : book.replace(calc[0], calc[0].replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"'))
      : book.replace(/(<\/sheets>(?:\s*<functionGroups[\s\S]*?(?:\/>|<\/functionGroups>))?(?:\s*<externalReferences>[\s\S]*?<\/externalReferences>)?(?:\s*<definedNames>[\s\S]*?<\/definedNames>|\s*<definedNames\/>)?)/, '$1<calcPr fullCalcOnLoad="1"/>')
    files['xl/workbook.xml'] = encoder.encode(next)
  }

  return zipSync(files)
}

/** Baixa o arquivo gerado com este nome. */
export function downloadXlsx(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
