import { createContext, useContext } from 'react'
import { LEGACY_ROUTE, PROCESSING_STAGES, normalizeRoute, type ProcessingStage } from '../config/processing'
import type { ColumnMapping } from '../config/sheets'

/** Categorias que já vêm com o sistema (nome traduzido em t.clientCategories.<id>). */
export type BuiltinCategory = 'itad' | 'dmd' | 'destruicao'

/** Coluna com título na aba de trabalho do modelo (a letra identifica a coluna). */
export interface TemplateColumn {
  key: string
  title: string
  /** Textos acima do título (ex.: "HDD INFORMATION", "HDD #1"). */
  groups: string[]
}

/**
 * Modelo de planilha da categoria (ex.: template do ITAD). O arquivo original
 * fica guardado para, no fim do lote, ser preenchido e devolvido ao cliente.
 */
export interface CategoryTemplate {
  fileName: string
  fileSize: number
  importedAt: string
  /** Arquivo original em base64. */
  data: string
  /** Todas as abas, com quantas linhas e colunas têm conteúdo. */
  sheets: { name: string; hidden: boolean; rows: number; columns: number }[]
  /** Aba onde se trabalha e a linha dos títulos dela. */
  workSheet: string
  headerRow: number
  columns: TemplateColumn[]
}

/** Pré-set: um conjunto de colunas usado numa etapa do lote (ex.: Conferência = receiving list). */
export interface CategoryPreset {
  id: string
  name: string
  /** Letras das colunas (TemplateColumn.key). */
  columns: string[]
  /** Etapa do lote em que a planilha do pré-set é gerada. Pré-sets antigos não têm (ainda não geram). */
  stage?: ProcessingStage
  /** O que vai em cada coluna do pré-set (coluna sem entrada fica em branco). */
  mapping?: ColumnMapping
}

/**
 * Planilha do Estoque: o mesmo modelo para todos os clientes, gerada na etapa
 * Estoque com os equipamentos das categorias escolhidas.
 */
export interface StockSheet {
  template?: CategoryTemplate
  mapping: ColumnMapping
  /** Categorias de dispositivo (Cadastros › Dispositivos) que entram na planilha. */
  deviceTypes: string[]
}

/**
 * Categoria de cliente. São sempre as que vêm com o sistema (não se cadastra,
 * desativa nem exclui). Em Cadastros › Categorias de clientes muda o nome,
 * importa o modelo da planilha e monta os pré-sets, na ordem das etapas do lote.
 */
export interface ClientCategory {
  id: string
  /** Nome digitado. null = categoria que veio com o sistema (nome traduzido). */
  name: string | null
  builtin?: BuiltinCategory
  template?: CategoryTemplate
  /** Na ordem das etapas do lote. */
  presets?: CategoryPreset[]
  /** Etapas que os lotes dos clientes desta categoria seguem por padrão; sem = o padrão do sistema. */
  stages?: ProcessingStage[]
}

export interface CategoryInput {
  name: string
  template?: CategoryTemplate
  presets: CategoryPreset[]
  stages: ProcessingStage[]
}

/** Etapas padrão de cada categoria do sistema, até alguém mudar na categoria. */
export const DEFAULT_STAGES: Record<BuiltinCategory, readonly ProcessingStage[]> = {
  itad: PROCESSING_STAGES.filter((s) => s !== 'cod'),
  dmd: PROCESSING_STAGES.filter((s) => s !== 'aguardarCliente' && s !== 'cod'),
  destruicao: ['conferencia', 'cod', 'estoque'],
}

/** Etapas padrão dos lotes da categoria (as escolhidas nela, ou as do sistema). */
export function categoryStages(category: ClientCategory | undefined): ProcessingStage[] {
  return normalizeRoute(category?.stages ?? (category?.builtin ? DEFAULT_STAGES[category.builtin] : LEGACY_ROUTE))
}

export interface Cliente {
  id: string
  name: string
  categoryId: string
  active: boolean
  createdAt: string
}

/**
 * storageFull = o navegador não tem mais espaço para guardar (ex.: planilha grande);
 * inUse = o cliente tem lotes e não pode ser excluído (só desativado).
 */
export type ClienteError = 'nameTaken' | 'notFound' | 'storageFull' | 'inUse'

export type ClienteResult<T = void> = { ok: true; value: T } | { ok: false; error: ClienteError }

export interface ClientesValue {
  clientes: Cliente[]
  categories: ClientCategory[]
  /** Nome da categoria no idioma atual. */
  categoryLabel: (categoryId: string) => string
  create: (input: { name: string; categoryId: string }) => ClienteResult<Cliente>
  /** Editar = só o nome (a categoria muda direto na lista). */
  rename: (id: string, name: string) => ClienteResult
  setCategory: (id: string, categoryId: string) => ClienteResult
  setActive: (id: string, active: boolean) => ClienteResult
  /** Cliente com lotes não pode ser excluído. */
  inUse: (id: string) => boolean
  remove: (id: string) => ClienteResult
  /**
   * Salva nome, modelo da planilha e pré-sets da categoria de uma vez
   * (nome igual ao traduzido volta a ser traduzido).
   */
  updateCategory: (id: string, input: CategoryInput) => ClienteResult
  /** Planilha do Estoque (a mesma para todas as categorias). */
  stockSheet: StockSheet
  updateStockSheet: (input: StockSheet) => ClienteResult
}

export const ClientesContext = createContext<ClientesValue | null>(null)

export function useClientes() {
  const value = useContext(ClientesContext)
  if (!value) throw new Error('useClientes precisa estar dentro de <ClientesProvider>')
  return value
}
