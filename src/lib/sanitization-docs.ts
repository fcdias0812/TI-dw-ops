import { unzlibSync, inflateSync } from 'fflate'

/** Programa que gerou o relatório de sanitização. */
export type SanitizationTool = 'ziperase' | 'blancco'
export type DocFormat = 'pdf' | 'json' | 'xml'

/** O que foi lido de um documento de sanitização. */
export interface DocRead {
  format: DocFormat
  tool?: SanitizationTool
  /** Serial do equipamento (JSON/XML). No PDF não há campo: os seriais do lote são procurados em `tokens`. */
  systemSerial?: string
  /** Seriais dos discos apagados (JSON/XML). */
  diskSerials: string[]
  /** Resultado do apagamento (JSON/XML): true = todos os discos deram certo. */
  passed?: boolean
  /** Palavras do texto (maiúsculas, só letras e números), para achar o serial. */
  tokens: string[]
}

/** Maior arquivo aceito (cada relatório tem dezenas de KB). */
export const MAX_DOC_BYTES = 5 * 1024 * 1024
export const DOC_ACCEPT = '.pdf,.json,.xml,application/pdf,application/json,text/xml,application/xml'

/** Serial do jeito que se compara: maiúsculas, só letras e números. */
export const normSerial = (s: string | undefined) => (s ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '')

const tokensOf = (text: string) =>
  Array.from(
    new Set(
      text
        .toUpperCase()
        .split(/[^0-9A-Z]+/)
        .filter((w) => w.length >= 4),
    ),
  )

function formatOf(file: File): DocFormat | null {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return 'pdf'
  if (name.endsWith('.json')) return 'json'
  if (name.endsWith('.xml')) return 'xml'
  return null
}

/* ---------- ZipErase (JSON) ---------- */

function readJson(text: string): DocRead | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
  const disks = Array.isArray(d.disk) ? (d.disk as Record<string, unknown>[]) : []
  const results = disks.map((x) => str(x.erase_result_display) ?? (x.erase_result === 1 ? 'Pass' : undefined))
  return {
    format: 'json',
    tool: 'chassis_serial' in d || 'system_serial' in d ? 'ziperase' : undefined,
    systemSerial: str(d.system_serial) ?? str(d.chassis_serial),
    diskSerials: disks.map((x) => str(x.serial)).filter((s): s is string => !!s),
    passed: results.length > 0 ? results.every((r) => r?.toLowerCase() === 'pass') : undefined,
    tokens: tokensOf(text),
  }
}

/* ---------- Blancco (XML) ---------- */

function readXml(text: string): DocRead | null {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) return null
  // <entries name="x"> e <entry name="y">: filhos diretos com aquele nome
  const children = (el: Element, tag: string, name: string) =>
    Array.from(el.children).filter((c) => c.tagName === tag && c.getAttribute('name') === name)
  const value = (el: Element, name: string) => children(el, 'entry', name)[0]?.textContent?.trim() || undefined
  const all = (name: string) => Array.from(doc.getElementsByTagName('entries')).filter((e) => e.getAttribute('name') === name)

  const system = all('system')[0]
  const erasures = all('erasure')
  const disks = erasures.flatMap((e) => children(e, 'entries', 'target').map((tg) => value(tg, 'serial')))
  const states = erasures.map((e) => value(e, 'state'))
  return {
    format: 'xml',
    tool: doc.getElementsByTagName('blancco_data').length > 0 ? 'blancco' : undefined,
    systemSerial: system ? value(system, 'serial') : undefined,
    diskSerials: disks.filter((s): s is string => !!s),
    passed: states.length > 0 ? states.every((s) => s?.toLowerCase() === 'successful') : undefined,
    tokens: tokensOf(text),
  }
}

/* ---------- PDF (texto) ---------- */

const latin1 = (b: Uint8Array) => {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return s
}

/**
 * Texto de um PDF simples (sem objetos comprimidos em grupo): lê as
 * sequências de texto `(…) Tj` e as de fonte com tabela ToUnicode (`<…> Tj`).
 * Basta para achar o serial nos relatórios do ZipErase e do Blancco.
 */
export function pdfText(bytes: Uint8Array): string {
  const raw = latin1(bytes)
  const offsets = new Map<number, number>()
  for (const m of raw.matchAll(/(\d+) 0 obj/g)) offsets.set(Number(m[1]), m.index)
  const obj = (n: number) => {
    const start = offsets.get(n)
    if (start === undefined) return ''
    const end = raw.indexOf('endobj', start)
    return raw.slice(start, end < 0 ? undefined : end)
  }
  const stream = (n: number): string | null => {
    const start = offsets.get(n)
    if (start === undefined) return null
    const o = obj(n)
    const i = o.indexOf('stream')
    const j = o.lastIndexOf('endstream')
    if (i < 0 || j < 0) return null
    let from = start + i + 6
    if (raw[from] === '\r') from++
    if (raw[from] === '\n') from++
    const data = bytes.subarray(from, start + j)
    if (!o.slice(0, i).includes('FlateDecode')) return latin1(data)
    try {
      return latin1(unzlibSync(data))
    } catch {
      try {
        return latin1(inflateSync(data))
      } catch {
        return null
      }
    }
  }
  const utf16 = (hex: string) => {
    let s = ''
    for (let k = 0; k + 4 <= hex.length; k += 4) s += String.fromCharCode(parseInt(hex.slice(k, k + 4), 16))
    return s
  }
  const cmap = (n: number) => {
    const map = new Map<number, string>()
    const s = stream(n) ?? ''
    for (const block of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) map.set(parseInt(m[1], 16), utf16(m[2]))
    }
    for (const block of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\[[^\]]*\]|<[0-9A-Fa-f]+>)/g)) {
        const a = parseInt(m[1], 16)
        const z = parseInt(m[2], 16)
        if (m[3].startsWith('[')) {
          ;[...m[3].matchAll(/<([0-9A-Fa-f]+)>/g)].forEach((u, k) => map.set(a + k, utf16(u[1])))
        } else {
          const base = parseInt(m[3].slice(1, -1), 16)
          for (let k = 0; k <= z - a && k < 65536; k++) map.set(a + k, String.fromCharCode(base + k))
        }
      }
    }
    return map
  }

  // fontes com ToUnicode e o nome de cada uma nos recursos (/F10 10 0 R)
  const fonts = new Map<number, Map<number, string>>()
  const names = new Map<string, number>()
  for (const n of offsets.keys()) {
    const o = obj(n)
    const tu = /\/Type\s*\/Font[\s\S]*?\/ToUnicode (\d+) 0 R/.exec(o)
    if (tu) fonts.set(n, cmap(Number(tu[1])))
    for (const block of o.matchAll(/\/Font\s*<<([\s\S]*?)>>/g)) {
      for (const m of block[1].matchAll(/\/(\w+) (\d+) 0 R/g)) names.set(m[1], Number(m[2]))
    }
  }

  const out: string[] = []
  for (const n of offsets.keys()) {
    if (!obj(n).includes('stream')) continue
    const c = stream(n)
    if (!c || !c.includes(' Tf')) continue
    let font = new Map<number, string>()
    for (const m of c.matchAll(/\/(\w+)\s+[\d.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj|\(((?:\\.|[^\\)])*)\)\s*Tj|(ET)/g)) {
      if (m[1]) font = fonts.get(names.get(m[1]) ?? -1) ?? new Map()
      else if (m[2]) {
        let s = ''
        for (let k = 0; k + 4 <= m[2].length; k += 4) s += font.get(parseInt(m[2].slice(k, k + 4), 16)) ?? ''
        out.push(s)
      } else if (m[3] !== undefined) out.push(m[3].replace(/\\(.)/g, '$1'))
      else out.push('\n')
    }
  }
  return out.join('')
}

/** Lê um documento de sanitização. null = formato não aceito ou arquivo que não dá para ler. */
export async function readSanitizationDoc(file: File): Promise<DocRead | null> {
  const format = formatOf(file)
  if (!format || file.size > MAX_DOC_BYTES) return null
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (format === 'json') return readJson(new TextDecoder().decode(bytes))
  if (format === 'xml') return readXml(new TextDecoder().decode(bytes))
  if (latin1(bytes.subarray(0, 5)) !== '%PDF-') return null
  const text = pdfText(bytes)
  // o nome do programa pode estar no texto ou só nos dados do arquivo (link, metadados)
  const lower = (text + latin1(bytes)).toLowerCase()
  return {
    format: 'pdf',
    tool: lower.includes('blancco') ? 'blancco' : lower.includes('ziperase') ? 'ziperase' : undefined,
    diskSerials: [],
    tokens: tokensOf(text),
  }
}
