import type { ProcessingStage } from '../../config/processing'
import { EMPTY_CELL, POWER_QUESTION, type ColumnMapping, type ColumnSource } from '../../config/sheets'
import type { CategoryTemplate } from '../../data/clientes-context'
import { nameIn, type DeviceQuestion, type DeviceType } from '../../data/devices-context'
import { stagePeriods, type Equipamento, type Lote } from '../../data/lotes-context'
import type { Language } from '../../i18n/context'
import { en } from '../../i18n/locales/en'
import { ptBR, type Dictionary } from '../../i18n/locales/pt-BR'
import { zhTW } from '../../i18n/locales/zh-TW'
import { fill } from '../../lib/fill'
import { fromBase64 } from '../../lib/xlsx-map'
import { fillWorkbook } from '../../lib/xlsx-fill'

/** Textos escritos na planilha no idioma da coluna (não no idioma da tela). */
const DICTIONARIES: Record<Language, Dictionary> = { 'pt-BR': ptBR, en, 'zh-TW': zhTW }

export interface SheetContext {
  lote: Lote
  clienteName: string
  types: DeviceType[]
  questions: DeviceQuestion[]
}

/**
 * Observação do equipamento: só o que é problema, nas perguntas escolhidas, na ordem
 * delas (ex.: "Não liga", "Senha na BIOS · Sem SSD"). Pergunta sem resposta não entra.
 * Bloqueio respondido Sim aparece com o texto da pergunta, sem o "?" (ex.: "Senha na BIOS").
 */
export function noteOf(e: Equipamento, source: ColumnSource, questions: DeviceQuestion[]) {
  const lang = source.lang ?? 'pt-BR'
  const d = DICTIONARIES[lang].sheets
  const parts: string[] = []
  for (const id of source.questions ?? []) {
    const answer = e.checks[id]
    const q = questions.find((x) => x.id === id)
    if (answer === undefined || !q) continue
    const text = nameIn(q.text, lang).replace(/[?？]\s*$/, '')
    if (id === POWER_QUESTION) {
      if (answer === false) parts.push(d.obsPowerOff)
    } else if (q.component) {
      if (answer === false) parts.push(fill(d.obsWithout, { name: nameIn(q.component, lang) }))
    } else if (q.block) {
      if (answer === true) parts.push(text)
    } else if (answer === false) {
      parts.push(fill(d.obsNo, { question: text }))
    }
  }
  return parts.join(' · ')
}

/** Texto de uma coluna para o equipamento. */
function valueOf(e: Equipamento, source: ColumnSource, ctx: SheetContext) {
  switch (source.data) {
    case 'serial':
    case 'patrimonio':
    case 'imei':
    case 'oQueE':
    case 'marca':
    case 'modelo':
      return e.info[source.data] ?? ''
    case 'categoria': {
      const type = ctx.types.find((x) => x.id === e.category)
      return type ? nameIn(type.name, source.lang ?? 'pt-BR') : e.category
    }
    case 'grade':
      return e.grade ?? ''
    case 'observacoes':
      return noteOf(e, source, ctx.questions)
    case 'lote':
      return ctx.lote.code
    case 'cliente':
      return ctx.clienteName
    case 'origem':
      return `${ctx.lote.code} ${ctx.clienteName}`.trim()
  }
}

/** Linhas da planilha: uma por equipamento, só nas colunas que têm conteúdo escolhido. */
export function sheetRows(equipamentos: Equipamento[], mapping: ColumnMapping, ctx: SheetContext) {
  return equipamentos.map((e) => Object.fromEntries(Object.entries(mapping).map(([col, source]) => [col, valueOf(e, source, ctx)])))
}

/**
 * Gera o arquivo: o modelo com as linhas escritas abaixo dos títulos.
 * keep = colunas do pré-set: as outras colunas com título saem do arquivo, e
 * informação que o equipamento não tem sai como "-" (sem keep, como na planilha
 * do Estoque: todas as colunas ficam e o que falta fica vazio).
 */
export function buildSheet(
  template: CategoryTemplate,
  mapping: ColumnMapping,
  equipamentos: Equipamento[],
  ctx: SheetContext,
  keep?: string[],
) {
  const kept = new Set(keep ?? template.columns.map((c) => c.key))
  const keys = new Set(template.columns.map((c) => c.key).filter((k) => kept.has(k)))
  const used = Object.fromEntries(Object.entries(mapping).filter(([key]) => keys.has(key)))
  return fillWorkbook(fromBase64(template.data), {
    sheetName: template.workSheet,
    startRow: template.headerRow + 1,
    columns: Object.keys(used),
    rows: sheetRows(equipamentos, used, ctx).map((row) =>
      keep ? Object.fromEntries(Object.entries(row).map(([col, text]) => [col, text.trim() ? text : EMPTY_CELL])) : row,
    ),
    removeColumns: template.columns.map((c) => c.key).filter((k) => !kept.has(k)),
  })
}

/** O lote já chegou (ou passou) desta etapa: a planilha dela pode ser gerada. */
export function reachedStage(lote: Lote, stage: ProcessingStage) {
  return Boolean(lote.finishedAt) || stagePeriods(lote).some((p) => p.stage === stage)
}
