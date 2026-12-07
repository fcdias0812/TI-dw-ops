import { colIndex, colLetter } from './xlsx-map'

/**
 * PROVISÓRIO (até o servidor em C#): apaga colunas inteiras de uma aba do .xlsx,
 * como "Excluir coluna" no Excel — as da direita andam para a esquerda.
 * Acerta tudo o que aponta para colunas da aba: células e fórmulas, larguras,
 * mesclagens, formatação condicional, validações, filtro, links, tabelas,
 * comentários, imagens e os nomes definidos (ex.: área de impressão).
 * Referência a uma coluna apagada vira #REF!, como no Excel.
 */

const decoder = new TextDecoder('utf-8')
const encoder = new TextEncoder()
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

/** Posições novas das colunas (1 = A) depois de apagar as escolhidas. */
class Shift {
  private removed: number[]
  constructor(removed: number[]) {
    this.removed = [...new Set(removed)].sort((a, b) => a - b)
  }
  private before(c: number) {
    let n = 0
    for (const d of this.removed) if (d < c) n++
    return n
  }
  has(c: number) {
    return this.removed.includes(c)
  }
  /** Coluna que fica: posição nova. Coluna que sai: posição da próxima que fica. */
  pos(c: number) {
    return c - this.before(c)
  }
  /** Faixa c1..c2: faixa nova, ou null se todas as colunas dela saem. */
  range(c1: number, c2: number): [number, number] | null {
    const left = c2 - c1 + 1 - (this.before(c2 + 1) - this.before(c1))
    if (left <= 0) return null
    const start = this.pos(c1)
    return [start, start + left - 1]
  }
}

const CELL = /^(\$?)([A-Z]{1,3})(\$?)(\d+)$/
const COL = /^(\$?)([A-Z]{1,3})$/

/** "B3", "A1:C9", "$B:$D" → referência nova (null = só colunas apagadas). Linhas inteiras ("1:3") ficam. */
function shiftArea(area: string, sh: Shift): string | null {
  const [a, b] = area.split(':')
  if (b === undefined) {
    const m = CELL.exec(a)
    if (!m) return area
    const c = colIndex(m[2])
    return sh.has(c) ? null : `${m[1]}${colLetter(sh.pos(c))}${m[3]}${m[4]}`
  }
  const ma = CELL.exec(a) ?? COL.exec(a)
  const mb = CELL.exec(b) ?? COL.exec(b)
  if (!ma || !mb) return area
  const ca = colIndex(ma[2])
  const cb = colIndex(mb[2])
  const r = sh.range(Math.min(ca, cb), Math.max(ca, cb))
  if (!r) return null
  const out = (m: RegExpExecArray, c: number) => (m.length === 5 ? `${m[1]}${colLetter(c)}${m[3]}${m[4]}` : `${m[1]}${colLetter(c)}`)
  return `${out(ma, r[0])}:${out(mb, r[1])}`
}

/** Lista separada por espaços (atributo sqref). null = não sobrou nada. */
function shiftSqref(sqref: string, sh: Shift): string | null {
  const parts = sqref
    .trim()
    .split(/\s+/)
    .map((x) => shiftArea(x, sh))
    .filter((x): x is string => Boolean(x))
  return parts.length ? parts.join(' ') : null
}

// referência numa fórmula, com a aba opcional na frente ('Minha aba'!A1, Aba!$A$1:$C$9, A:C)
const FORMULA_REF =
  /(^|[^A-Za-z0-9_.!'$])((?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\$?[A-Z]{1,3}:\$?[A-Z]{1,3})(?![A-Za-z0-9_(!])/g

/**
 * Fórmula com as referências à aba acertadas. Textos entre aspas não mudam.
 * local = a fórmula está na própria aba (referência sem nome de aba aponta para ela).
 */
function shiftFormula(formula: string, sheetName: string, sh: Shift, local: boolean) {
  return formula
    .split('"')
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part.replace(FORMULA_REF, (all, lead: string, prefix: string | undefined, area: string) => {
            if (prefix) {
              const name = prefix.slice(0, -1).replace(/^'(.*)'$/, '$1').replace(/''/g, "'")
              if (name !== sheetName) return all
            } else if (!local) {
              return all
            }
            return `${lead}${prefix ?? ''}${shiftArea(area, sh) ?? '#REF!'}`
          }),
    )
    .join('"')
}

const childrenNamed = (el: Element, local: string) => Array.from(el.children).filter((c) => c.localName === local)
const descendants = (el: Element | Document, local: string) =>
  Array.from(el.getElementsByTagName('*')).filter((x) => x.localName === local)

function parse(bytes: Uint8Array | undefined) {
  if (!bytes) return null
  const doc = new DOMParser().parseFromString(decoder.decode(bytes), 'application/xml')
  return doc.getElementsByTagName('parsererror').length > 0 ? null : doc
}

function serialize(doc: Document) {
  return encoder.encode(XML_HEAD + new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, ''))
}

/** Arquivos ligados à aba (tabelas, comentários, desenhos), pelo tipo da relação. */
function relatedParts(files: Record<string, Uint8Array>, sheetPath: string) {
  const slash = sheetPath.lastIndexOf('/')
  const dir = sheetPath.slice(0, slash)
  const rels = parse(files[`${dir}/_rels/${sheetPath.slice(slash + 1)}.rels`])
  if (!rels) return []
  return descendants(rels, 'Relationship').map((r) => {
    const target = r.getAttribute('Target') ?? ''
    const parts = target.startsWith('/') ? target.slice(1).split('/') : [...dir.split('/'), ...target.split('/')]
    const out: string[] = []
    for (const p of parts) {
      if (p === '..') out.pop()
      else if (p !== '.' && p !== '') out.push(p)
    }
    return { type: (r.getAttribute('Type') ?? '').split('/').pop() ?? '', path: out.join('/') }
  })
}

/** Célula com fórmula de texto que perdeu a fórmula: guarda o texto como texto comum. */
function keepValueOnly(cell: Element, ns: string | null) {
  const f = childrenNamed(cell, 'f')[0]
  if (f) cell.removeChild(f)
  if (cell.getAttribute('t') === 'str') {
    const v = childrenNamed(cell, 'v')[0]
    const text = v?.textContent ?? ''
    if (v) cell.removeChild(v)
    cell.setAttribute('t', 'inlineStr')
    const is = cell.ownerDocument.createElementNS(ns, 'is')
    const t = cell.ownerDocument.createElementNS(ns, 't')
    t.textContent = text
    is.appendChild(t)
    cell.appendChild(is)
  }
}

/**
 * Apaga as colunas (letras) da aba já aberta em `doc` e acerta os outros arquivos do
 * zip que apontam para ela. O XML da própria aba é gravado por quem chamou.
 */
export function removeColumns(files: Record<string, Uint8Array>, sheetPath: string, sheetName: string, doc: Document, letters: string[]) {
  if (letters.length === 0) return
  const sh = new Shift(letters.map(colIndex))
  const root = doc.documentElement
  const ns = root.namespaceURI
  const fixSqref = (el: Element, attr: string) => {
    const v = el.getAttribute(attr)
    if (v === null) return true
    const next = shiftSqref(v, sh)
    if (next) el.setAttribute(attr, next)
    return next !== null
  }
  const fixFormulaText = (el: Element) => {
    if (el.textContent) el.textContent = shiftFormula(el.textContent, sheetName, sh, true)
  }
  const removeIfEmpty = (parent: Element | undefined, child: string) => {
    if (!parent) return
    const left = childrenNamed(parent, child).length
    if (left === 0) parent.parentNode?.removeChild(parent)
    else if (parent.hasAttribute('count')) parent.setAttribute('count', String(left))
  }

  // 1. células: as das colunas apagadas saem, as outras mudam de letra
  const sheetData = childrenNamed(root, 'sheetData')[0]
  const rows = sheetData ? childrenNamed(sheetData, 'row') : []
  const lostShared = new Set<string>()
  for (const row of rows) {
    row.removeAttribute('spans')
    for (const cell of childrenNamed(row, 'c')) {
      const m = CELL.exec(cell.getAttribute('r') ?? '')
      if (!m) continue
      const f = childrenNamed(cell, 'f')[0]
      if (sh.has(colIndex(m[2]))) {
        // fórmula compartilhada cuja "mestra" sai: as outras células dela ficam só com o valor
        if (f?.getAttribute('t') === 'shared' && f.hasAttribute('ref')) lostShared.add(f.getAttribute('si') ?? '')
        row.removeChild(cell)
      }
    }
  }
  for (const row of rows) {
    for (const cell of childrenNamed(row, 'c')) {
      const m = CELL.exec(cell.getAttribute('r') ?? '')
      if (!m) continue
      cell.setAttribute('r', `${colLetter(sh.pos(colIndex(m[2])))}${m[4]}`)
      const f = childrenNamed(cell, 'f')[0]
      if (!f) continue
      if (f.getAttribute('t') === 'shared' && lostShared.has(f.getAttribute('si') ?? '')) {
        keepValueOnly(cell, ns)
        continue
      }
      fixFormulaText(f)
      if (f.hasAttribute('ref') && !fixSqref(f, 'ref')) keepValueOnly(cell, ns)
    }
  }

  // 2. larguras e estilos de coluna (<col min max>)
  const cols = childrenNamed(root, 'cols')[0]
  if (cols) {
    for (const col of childrenNamed(cols, 'col')) {
      const r = sh.range(Number(col.getAttribute('min')), Number(col.getAttribute('max')))
      if (!r) cols.removeChild(col)
      else {
        col.setAttribute('min', String(r[0]))
        col.setAttribute('max', String(r[1]))
      }
    }
    removeIfEmpty(cols, 'col')
  }

  // 3. área usada, seleção e painel congelado
  for (const dim of childrenNamed(root, 'dimension')) if (!fixSqref(dim, 'ref')) dim.setAttribute('ref', 'A1')
  for (const sel of descendants(root, 'selection')) {
    if (!fixSqref(sel, 'activeCell')) sel.setAttribute('activeCell', 'A1')
    if (!fixSqref(sel, 'sqref')) sel.setAttribute('sqref', sel.getAttribute('activeCell') ?? 'A1')
  }
  for (const pane of descendants(root, 'pane')) {
    const m = CELL.exec(pane.getAttribute('topLeftCell') ?? '')
    if (m) pane.setAttribute('topLeftCell', `${colLetter(Math.max(1, sh.pos(colIndex(m[2]))))}${m[4]}`)
    const split = Number(pane.getAttribute('xSplit'))
    if (split > 0 && pane.getAttribute('state')?.startsWith('frozen')) pane.setAttribute('xSplit', String(sh.pos(split + 1) - 1))
  }

  // 4. mesclagens
  const merges = childrenNamed(root, 'mergeCells')[0]
  if (merges) {
    for (const mc of childrenNamed(merges, 'mergeCell')) {
      const ok = fixSqref(mc, 'ref')
      const [a, b] = (mc.getAttribute('ref') ?? '').split(':')
      if (!ok || !b || a === b) merges.removeChild(mc)
    }
    removeIfEmpty(merges, 'mergeCell')
  }

  // 5. formatação condicional, validações, links, erros ignorados, áreas protegidas
  for (const cf of childrenNamed(root, 'conditionalFormatting')) {
    if (!fixSqref(cf, 'sqref')) root.removeChild(cf)
    else for (const f of descendants(cf, 'formula')) fixFormulaText(f)
  }
  const validations = childrenNamed(root, 'dataValidations')[0]
  if (validations) {
    for (const dv of childrenNamed(validations, 'dataValidation')) {
      if (!fixSqref(dv, 'sqref')) validations.removeChild(dv)
      else for (const f of [...childrenNamed(dv, 'formula1'), ...childrenNamed(dv, 'formula2')]) fixFormulaText(f)
    }
    removeIfEmpty(validations, 'dataValidation')
  }
  const links = childrenNamed(root, 'hyperlinks')[0]
  if (links) {
    for (const h of childrenNamed(links, 'hyperlink')) if (!fixSqref(h, 'ref')) links.removeChild(h)
    removeIfEmpty(links, 'hyperlink')
  }
  for (const group of ['ignoredErrors', 'protectedRanges']) {
    const parent = childrenNamed(root, group)[0]
    if (!parent) continue
    const item = group === 'ignoredErrors' ? 'ignoredError' : 'protectedRange'
    for (const el of childrenNamed(parent, item)) if (!fixSqref(el, 'sqref')) parent.removeChild(el)
    removeIfEmpty(parent, item)
  }
  // versões novas do Excel guardam validações e formatação condicional também em <extLst>
  for (const sq of descendants(root, 'sqref')) {
    const next = shiftSqref(sq.textContent ?? '', sh)
    if (next) sq.textContent = next
    else sq.parentNode?.parentNode?.removeChild(sq.parentNode)
  }
  for (const ext of childrenNamed(root, 'extLst')) for (const f of descendants(ext, 'f')) fixFormulaText(f)

  // 6. filtro da aba
  for (const af of childrenNamed(root, 'autoFilter')) shiftAutoFilter(af, sh)

  // 7. quebras de página entre colunas
  const breaks = childrenNamed(root, 'colBreaks')[0]
  if (breaks) {
    const seen = new Set<number>()
    for (const brk of childrenNamed(breaks, 'brk')) {
      const id = sh.pos(Number(brk.getAttribute('id')) + 1) - 1
      if (id <= 0 || seen.has(id)) breaks.removeChild(brk)
      else {
        seen.add(id)
        brk.setAttribute('id', String(id))
      }
    }
    if (breaks.hasAttribute('manualBreakCount')) breaks.setAttribute('manualBreakCount', String(seen.size))
    removeIfEmpty(breaks, 'brk')
  }

  // 8. arquivos ligados à aba
  for (const part of relatedParts(files, sheetPath)) {
    if (!files[part.path]) continue
    if (part.type === 'vmlDrawing') {
      files[part.path] = encoder.encode(shiftVml(decoder.decode(files[part.path]), sh))
      continue
    }
    const xml = parse(files[part.path])
    if (!xml) continue
    if (part.type === 'comments') {
      for (const c of descendants(xml, 'comment')) if (!fixSqref(c, 'ref')) c.parentNode?.removeChild(c)
    } else if (part.type === 'threadedComment') {
      for (const c of descendants(xml, 'threadedComment')) if (!fixSqref(c, 'ref')) c.parentNode?.removeChild(c)
    } else if (part.type === 'table') {
      shiftTable(xml.documentElement, sh)
    } else if (part.type === 'drawing') {
      for (const anchor of [...descendants(xml, 'from'), ...descendants(xml, 'to')]) {
        const col = childrenNamed(anchor, 'col')[0]
        if (col) col.textContent = String(sh.pos(Number(col.textContent) + 1) - 1)
      }
    } else continue
    files[part.path] = serialize(xml)
  }

  // 9. fórmulas das outras abas e nomes definidos (ex.: área de impressão) que apontam para esta aba
  const quoted = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&apos;')
  for (const [path, bytes] of Object.entries(files)) {
    const isSheet = /^xl\/worksheets\/[^/]+\.xml$/.test(path) && path !== sheetPath
    if (!isSheet && path !== 'xl/workbook.xml') continue
    const text = decoder.decode(bytes)
    if (!text.includes(sheetName) && !text.includes(quoted(sheetName))) continue
    const xml = parse(bytes)
    if (!xml) continue
    for (const el of descendants(xml, isSheet ? 'f' : 'definedName')) {
      if (el.textContent) el.textContent = shiftFormula(el.textContent, sheetName, sh, false)
    }
    files[path] = serialize(xml)
  }

  // 10. fórmulas mudaram de lugar: a lista de cálculo do Excel sai (ele recria sozinho)
  if (files['xl/calcChain.xml']) {
    delete files['xl/calcChain.xml']
    const strip = (name: string, pattern: RegExp) => {
      if (files[name]) files[name] = encoder.encode(decoder.decode(files[name]).replace(pattern, ''))
    }
    strip('[Content_Types].xml', /<Override[^>]*calcChain\.xml"[^>]*\/>/g)
    strip('xl/_rels/workbook.xml.rels', /<Relationship[^>]*calcChain\.xml"[^>]*\/>/g)
  }
}

/** Filtro (da aba ou de uma tabela): área nova e as colunas filtradas renumeradas. */
function shiftAutoFilter(af: Element, sh: Shift) {
  const ref = af.getAttribute('ref') ?? ''
  const start = CELL.exec(ref.split(':')[0])
  const next = shiftSqref(ref, sh)
  if (!next || !start) {
    af.parentNode?.removeChild(af)
    return
  }
  af.setAttribute('ref', next)
  const first = colIndex(start[2])
  const newFirst = sh.pos(first)
  for (const fc of childrenNamed(af, 'filterColumn')) {
    const abs = first + Number(fc.getAttribute('colId'))
    if (sh.has(abs)) af.removeChild(fc)
    else fc.setAttribute('colId', String(sh.pos(abs) - newFirst))
  }
}

/** Tabela do Excel: área nova e as colunas apagadas saem da lista dela. */
function shiftTable(table: Element, sh: Shift) {
  const ref = table.getAttribute('ref') ?? ''
  const start = CELL.exec(ref.split(':')[0])
  const next = shiftSqref(ref, sh)
  if (!next || !start) return
  const first = colIndex(start[2])
  const columns = childrenNamed(table, 'tableColumns')[0]
  if (columns) {
    childrenNamed(columns, 'tableColumn').forEach((tc, i) => {
      if (sh.has(first + i)) columns.removeChild(tc)
    })
    columns.setAttribute('count', String(childrenNamed(columns, 'tableColumn').length))
  }
  for (const af of childrenNamed(table, 'autoFilter')) shiftAutoFilter(af, sh)
  table.setAttribute('ref', next)
}

/** Caixinhas dos comentários antigos (VML, que nem sempre é XML válido): por texto. */
function shiftVml(vml: string, sh: Shift) {
  return vml.replace(/<v:shape\b[\s\S]*?<\/v:shape>/g, (shape) => {
    const col = /<x:Column>\s*(\d+)\s*<\/x:Column>/.exec(shape)
    if (!col) return shape
    if (sh.has(Number(col[1]) + 1)) return ''
    const at = (c: string) => String(sh.pos(Number(c) + 1) - 1)
    return shape
      .replace(/<x:Column>\s*(\d+)\s*<\/x:Column>/, (_, c: string) => `<x:Column>${at(c)}</x:Column>`)
      .replace(/<x:Anchor>([^<]*)<\/x:Anchor>/, (_, a: string) => {
        const v = a.split(',').map((x) => x.trim())
        if (v.length === 8) {
          v[0] = at(v[0])
          v[4] = at(v[4])
        }
        return `<x:Anchor>${v.join(', ')}</x:Anchor>`
      })
  })
}
