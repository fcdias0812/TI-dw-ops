import { unzipSync } from 'fflate'

/**
 * Leitor de planilhas .xlsx no navegador (sem servidor).
 * Aqui só se LÊ (o preenchimento provisório está em xlsx-fill.ts): abre o arquivo (um zip de XML), mapeia as abas e as células com
 * conteúdo, acha a linha dos títulos e monta a lista de colunas.
 * Quando houver servidor (C#/.NET), o preenchimento da planilha no fim do lote
 * fica lá; este arquivo continua servindo para a tela de configuração.
 */

/** Tamanho máximo do arquivo aceito (o modelo fica guardado no navegador). */
export const MAX_XLSX_BYTES = 2 * 1024 * 1024
/** Até onde se procura a linha dos títulos. */
export const HEADER_SEARCH_ROWS = 20
/** Proteção contra arquivo "bomba" (zip que descompacta para um tamanho enorme). */
const MAX_UNZIPPED_BYTES = 60 * 1024 * 1024

export type XlsxErrorCode = 'invalid' | 'tooBig' | 'empty'

export class XlsxError extends Error {
  readonly code: XlsxErrorCode
  constructor(code: XlsxErrorCode) {
    super(code)
    this.code = code
  }
}

/** Uma coluna com título, na linha dos títulos da aba de trabalho. */
export interface SheetColumn {
  /** Letra da coluna (A, B… AA). É a identificação da coluna. */
  key: string
  title: string
  /** Textos acima do título, de cima para baixo (ex.: "HDD INFORMATION", "HDD #1"). */
  groups: string[]
}

export interface SheetMap {
  name: string
  hidden: boolean
  /** Linhas e colunas que têm algum conteúdo. */
  rows: number
  columns: number
  /** Linha dos títulos encontrada sozinha (null = aba sem conteúdo). */
  headerRow: number | null
  /** Células das primeiras linhas: linha → (índice da coluna → texto). */
  top: Map<number, Map<number, string>>
  /** Todas as células com conteúdo: linha → (índice da coluna → texto). */
  cells: Map<number, Map<number, string>>
  merges: { r1: number; c1: number; r2: number; c2: number }[]
}

export interface WorkbookMap {
  sheets: SheetMap[]
  /** Aba sugerida como de trabalho: a que tem mais colunas com título. */
  suggestedSheet: string | null
}

/**
 * Elementos pelo nome local, sem depender do namespace: o Excel salva no
 * formato comum (schemas.openxmlformats.org) ou no "Strict" (purl.oclc.org).
 */
function all(root: Document | Element, local: string) {
  return Array.from(root.getElementsByTagName('*')).filter((e) => e.localName === local)
}

/** Atributo r:id da aba (namespace de relações comum ou Strict). */
function relId(el: Element) {
  for (const a of Array.from(el.attributes)) {
    if (a.localName === 'id' && a.namespaceURI?.endsWith('relationships')) return a.value
  }
  return ''
}

/** "AC" → 28 (A = 1). */
export function colIndex(letters: string) {
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n
}

/** 28 → "AC". */
export function colLetter(index: number) {
  let s = ''
  let n = index
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function parseRef(ref: string) {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(ref.trim().toUpperCase())
  return m ? { c: colIndex(m[1]), r: Number(m[2]) } : null
}

const decoder = new TextDecoder('utf-8')

function parseXml(bytes: Uint8Array | undefined) {
  if (!bytes) return null
  const doc = new DOMParser().parseFromString(decoder.decode(bytes), 'application/xml')
  return doc.getElementsByTagName('parsererror').length > 0 ? null : doc
}

/** Filhos diretos com o nome local pedido (ignora o prefixo do namespace). */
function children(el: Element, local: string) {
  return Array.from(el.children).filter((c) => c.localName === local)
}

/** Texto de um <si> ou <is>: <t> direto ou <r><t> (texto formatado); ignora a fonética (<rPh>). */
function richText(el: Element) {
  const direct = children(el, 't')
  if (direct.length > 0) return direct.map((t) => t.textContent ?? '').join('')
  return children(el, 'r')
    .flatMap((r) => children(r, 't'))
    .map((t) => t.textContent ?? '')
    .join('')
}

/** Caminho do arquivo de destino de uma relação, a partir da pasta "xl/". */
function resolveTarget(target: string) {
  if (target.startsWith('/')) return target.slice(1)
  const parts = ['xl', ...target.split('/')]
  const out: string[] = []
  for (const p of parts) {
    if (p === '..') out.pop()
    else if (p !== '.' && p !== '') out.push(p)
  }
  return out.join('/')
}

/**
 * Linha dos títulos: entre as primeiras linhas, a que tem mais textos
 * DIFERENTES (a linha "Cliente / Re-Teck" repete os mesmos valores e perde).
 * Empate: fica a de cima.
 */
type Merge = SheetMap['merges'][number]

/**
 * Títulos de uma linha, contando os mesclados de cima para baixo (ex.: "Serial" mesclado em A2:A3
 * é título da coluna A também quando a linha dos títulos é a 3).
 */
function headerCells(top: Map<number, Map<number, string>>, merges: Merge[], headerRow: number) {
  const cells = new Map(top.get(headerRow) ?? [])
  for (const m of merges) {
    if (m.r1 < headerRow && m.r2 >= headerRow && !cells.has(m.c1)) {
      const text = top.get(m.r1)?.get(m.c1)
      if (text) cells.set(m.c1, text)
    }
  }
  return cells
}

function detectHeaderRow(top: Map<number, Map<number, string>>, merges: Merge[]) {
  let best: number | null = null
  let bestScore = 0
  for (let r = 1; r <= HEADER_SEARCH_ROWS; r++) {
    if (!top.has(r)) continue
    const row = headerCells(top, merges, r)
    const distinct = new Set(Array.from(row.values()).map((v) => v.toLowerCase()))
    if (distinct.size > bestScore) {
      best = r
      bestScore = distinct.size
    }
  }
  return best
}

/** Caminho, dentro do zip, do XML da aba com este nome (null = não existe). Usado também para preencher a planilha. */
export function sheetPathIn(files: Record<string, Uint8Array>, sheetName: string): string | null {
  const workbook = parseXml(files['xl/workbook.xml'])
  const rels = parseXml(files['xl/_rels/workbook.xml.rels'])
  if (!workbook || !rels) return null
  const sheet = all(workbook, 'sheet').find((s) => s.getAttribute('name') === sheetName)
  if (!sheet) return null
  const rid = relId(sheet)
  const rel = all(rels, 'Relationship').find((r) => r.getAttribute('Id') === rid)
  const target = rel?.getAttribute('Target')
  return target ? resolveTarget(target) : null
}

/** Lê o arquivo e mapeia todas as abas. Lança XlsxError se não for uma planilha .xlsx válida. */
export function readWorkbook(bytes: Uint8Array): WorkbookMap {
  if (bytes.byteLength > MAX_XLSX_BYTES) throw new XlsxError('tooBig')

  let files: Record<string, Uint8Array>
  try {
    let total = 0
    files = unzipSync(bytes, {
      filter: (f) => {
        if (!f.name.endsWith('.xml') && !f.name.endsWith('.rels')) return false
        total += f.originalSize
        if (total > MAX_UNZIPPED_BYTES) throw new XlsxError('tooBig')
        return true
      },
    })
  } catch (e) {
    if (e instanceof XlsxError) throw e
    throw new XlsxError('invalid')
  }

  const workbook = parseXml(files['xl/workbook.xml'])
  const rels = parseXml(files['xl/_rels/workbook.xml.rels'])
  if (!workbook || !rels) throw new XlsxError('invalid')

  const targets = new Map<string, string>()
  for (const rel of all(rels, 'Relationship')) {
    const id = rel.getAttribute('Id')
    const target = rel.getAttribute('Target')
    if (id && target) targets.set(id, resolveTarget(target))
  }

  const shared: string[] = []
  const sst = parseXml(files['xl/sharedStrings.xml'])
  if (sst) for (const si of children(sst.documentElement, 'si')) shared.push(richText(si))

  const sheetEls = all(workbook, 'sheet')
  const sheets: SheetMap[] = sheetEls.map((s) => {
    const name = s.getAttribute('name') ?? ''
    const hidden = (s.getAttribute('state') ?? 'visible') !== 'visible'
    const rid = relId(s)
    const doc = parseXml(files[targets.get(rid) ?? ''])
    const top = new Map<number, Map<number, string>>()
    const cells = new Map<number, Map<number, string>>()
    const merges: SheetMap['merges'] = []
    const usedRows = new Set<number>()
    const usedCols = new Set<number>()

    if (doc) {
      let rowCounter = 0
      for (const row of all(doc, 'row')) {
        rowCounter = Number(row.getAttribute('r')) || rowCounter + 1
        let colCounter = 0
        for (const c of children(row, 'c')) {
          const pos = parseRef(c.getAttribute('r') ?? '')
          colCounter = pos ? pos.c : colCounter + 1
          const r = pos ? pos.r : rowCounter
          const type = c.getAttribute('t')
          const v = children(c, 'v')[0]?.textContent ?? ''
          let text: string
          if (type === 's') text = shared[Number(v)] ?? ''
          else if (type === 'inlineStr') text = children(c, 'is')[0] ? richText(children(c, 'is')[0]) : ''
          else if (type === 'b') text = v === '1' ? 'TRUE' : v === '0' ? 'FALSE' : ''
          else text = v
          text = text.replace(/\s+/g, ' ').trim()
          if (!text) continue
          usedRows.add(r)
          usedCols.add(colCounter)
          if (!cells.has(r)) cells.set(r, new Map())
          cells.get(r)!.set(colCounter, text)
          if (r <= HEADER_SEARCH_ROWS) {
            if (!top.has(r)) top.set(r, new Map())
            top.get(r)!.set(colCounter, text)
          }
        }
      }
      for (const m of all(doc, 'mergeCell')) {
        const [a, b] = (m.getAttribute('ref') ?? '').split(':')
        const p1 = parseRef(a ?? '')
        const p2 = parseRef(b ?? a ?? '')
        if (p1 && p2) merges.push({ r1: p1.r, c1: p1.c, r2: p2.r, c2: p2.c })
      }
    }

    return {
      name,
      hidden,
      rows: usedRows.size,
      columns: usedCols.size,
      headerRow: detectHeaderRow(top, merges),
      top,
      cells,
      merges,
    }
  })

  if (sheets.length === 0) throw new XlsxError('invalid')
  if (sheets.every((s) => s.rows === 0)) throw new XlsxError('empty')

  let suggestedSheet: string | null = null
  let most = 0
  for (const s of sheets) {
    const n = s.headerRow ? sheetColumns(s, s.headerRow).length : 0
    if (n > most) {
      most = n
      suggestedSheet = s.name
    }
  }
  return { sheets, suggestedSheet }
}

/** Texto da célula, levando em conta células mescladas (vale o texto do canto de cima à esquerda). */
function cellText(sheet: SheetMap, r: number, c: number) {
  const own = sheet.top.get(r)?.get(c)
  if (own) return own
  const m = sheet.merges.find((x) => r >= x.r1 && r <= x.r2 && c >= x.c1 && c <= x.c2)
  return m ? (sheet.top.get(m.r1)?.get(m.c1) ?? '') : ''
}

/** Colunas com título na linha `headerRow`, com os textos de cima como grupos. */
export function sheetColumns(sheet: SheetMap, headerRow: number): SheetColumn[] {
  if (!sheet.top.has(headerRow)) return []
  const header = headerCells(sheet.top, sheet.merges, headerRow)
  // célula mesclada que desce até a linha dos títulos é o próprio título, não um grupo
  const reachesHeader = (r: number, c: number) =>
    sheet.merges.some((m) => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2 && m.r2 >= headerRow)
  return Array.from(header.entries())
    .sort(([a], [b]) => a - b)
    .map(([c, title]) => {
      const groups: string[] = []
      for (let r = 1; r < headerRow; r++) {
        if (reachesHeader(r, c)) continue
        const g = cellText(sheet, r, c)
        if (g && groups[groups.length - 1] !== g) groups.push(g)
      }
      return { key: colLetter(c), title, groups }
    })
}

/** Linhas (até HEADER_SEARCH_ROWS) que têm conteúdo — opções de "linha dos títulos". */
export function candidateHeaderRows(sheet: SheetMap) {
  return Array.from(sheet.top.keys()).sort((a, b) => a - b)
}

/** Arquivo → base64 (para guardar o modelo original). */
export function toBase64(bytes: Uint8Array) {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  return btoa(bin)
}

export function fromBase64(b64: string) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Linhas abaixo da linha dos títulos que têm algum conteúdo (ex.: a lista de dispositivos do cliente). */
export function sheetRecords(sheet: SheetMap, headerRow: number) {
  return Array.from(sheet.cells.entries())
    .filter(([r]) => r > headerRow)
    .sort(([a], [b]) => a - b)
    .map(([row, values]) => ({ row, values }))
}
