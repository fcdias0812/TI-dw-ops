import type { Language } from '../i18n/context'
import { PROCESSING_STAGES, type ProcessingStage } from './processing'
import { SSD_QUESTION } from './devices'

/**
 * PLANILHAS GERADAS — o que o sistema escreve em cada coluna.
 * Cada pré-set da categoria de cliente (Cadastros › Categorias de clientes) é
 * usado numa etapa do lote (ex.: Conferência = receiving list) e diz o que vai
 * em cada coluna dele. A planilha do Estoque é uma só, para todos os clientes.
 * Nomes nas telas em t.sheets.data.<dado> (nos 3 idiomas).
 */

/** O que pode ir numa coluna. */
export const SHEET_DATA = [
  'serial',
  'patrimonio',
  'imei',
  'oQueE',
  'categoria',
  'marca',
  'modelo',
  'grade',
  'observacoes',
  'lote',
  'cliente',
  'origem',
] as const
export type SheetData = (typeof SHEET_DATA)[number]

/** Dados escritos num idioma escolhido na coluna (ex.: observação em português e outra em inglês). */
export const TRANSLATED_DATA: readonly SheetData[] = ['categoria', 'observacoes']

/** O que vai numa coluna: o dado e, quando é traduzido, o idioma; na observação, as perguntas que entram. */
export interface ColumnSource {
  data: SheetData
  lang?: Language
  /** Só na observação: perguntas de Sim ou Não que entram (quando a resposta é um problema). */
  questions?: string[]
}

/** Letra da coluna → o que vai nela. Coluna sem entrada fica em branco. */
export type ColumnMapping = Record<string, ColumnSource>

/** Etapas em que um pré-set pode ser usado (o Estoque tem a planilha própria, igual para todos). */
export const PRESET_STAGES: readonly ProcessingStage[] = PROCESSING_STAGES.filter((s) => s !== 'estoque')

/** Pergunta "Liga?": resposta Não vira "Não liga" na observação. */
export const POWER_QUESTION = 'liga'

/** Perguntas que entram na observação quando ninguém escolheu outras. */
/** O que vai na célula quando o equipamento não tem a informação (planilhas dos pré-sets). */
export const EMPTY_CELL = '-'

export const DEFAULT_NOTE_QUESTIONS = [POWER_QUESTION, 'senhaBios', 'autopilot', SSD_QUESTION, 'temRam']

/** Categorias de dispositivo da planilha do Estoque quando ninguém escolheu outras. */
export const DEFAULT_STOCK_TYPES = ['notebook', 'macbook']

/** Idioma padrão de cada dado traduzido. */
export const sourceOf = (data: SheetData, lang: Language = 'pt-BR'): ColumnSource =>
  data === 'observacoes'
    ? { data, lang, questions: [...DEFAULT_NOTE_QUESTIONS] }
    : TRANSLATED_DATA.includes(data)
      ? { data, lang }
      : { data }

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Sugestão pelo título da coluna (o usuário confere e troca). Ex.: "SERIAL" → serial;
 * "OBS" → observação em português; "Comments" → observação em inglês.
 */
export function suggestSource(title: string): ColumnSource | undefined {
  const s = plain(title)
  if (/observation|comment|remark|\bnotes?\b/.test(s)) return sourceOf('observacoes', 'en')
  if (/\bobs\b|observa/.test(s)) return sourceOf('observacoes', 'pt-BR')
  if (/imei/.test(s)) return { data: 'imei' }
  if (/serial|s\/n|\bsn\b/.test(s)) return { data: 'serial' }
  if (/patrim|asset|\btag\b/.test(s)) return { data: 'patrimonio' }
  if (/marca|brand|fabricante|manufacturer|\bmake\b/.test(s)) return { data: 'marca' }
  if (/modelo|\bmodel\b/.test(s)) return { data: 'modelo' }
  if (/categor|\btype\b|\btipo\b/.test(s)) return sourceOf('categoria', /categor(y|ies)|\btype\b/.test(s) ? 'en' : 'pt-BR')
  if (/^grade\b/.test(s.trim())) return { data: 'grade' }
  if (/origem|origin/.test(s)) return { data: 'origem' }
  if (/\blote\b|\blot\b|batch/.test(s)) return { data: 'lote' }
  if (/cliente|client|customer/.test(s)) return { data: 'cliente' }
  return undefined
}

/** Sugestões para as colunas que ainda não têm nada escolhido (não troca o que o usuário já escolheu). */
export function suggestMapping(columns: { key: string; title: string }[], current: ColumnMapping = {}): ColumnMapping {
  const next: ColumnMapping = { ...current }
  for (const col of columns) {
    if (next[col.key]) continue
    const s = suggestSource(col.title)
    if (s) next[col.key] = s
  }
  return next
}
