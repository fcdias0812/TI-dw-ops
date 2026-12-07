import { createContext, useContext } from 'react'
import { FULL_ROUTE_CATEGORIES, PROCESSING_STAGES, STOCK_ENTRY_AFTER, type Grade } from '../config/processing'
import type { StockDestination, StockStatus } from '../config/stock'
import { stagePeriods, type Lote, type StagePeriod } from './lotes-context'

export interface StockActor {
  id: string
  name: string
}

export type StockEventKind = 'entry' | 'edit' | 'move' | 'reserve' | 'unreserve' | 'exit'

/** Um acontecimento do item (histórico). */
export interface StockEvent {
  kind: StockEventKind
  at: string
  by: StockActor
  /** Mudança de pallet: de onde → para onde (id do pallet; null = fora de pallet). */
  from?: string | null
  to?: string | null
  destination?: StockDestination
  note?: string
  /** Quantas unidades (reserva ou saída de parte de uma quantidade). */
  quantity?: number
}

/**
 * Registro guardado no servidor (coleção stockItems).
 * - Equipamento de lote: só existe depois da primeira mudança (pallet, reserva, saída); antes disso
 *   ele já aparece no Estoque, vindo do lote. Id = `lote:<lote>:<equipamento>`.
 * - Entrada manual (ativo ou quantidade sem lote no sistema): tem os próprios dados.
 */
export interface StockRecord {
  id: string
  source: 'lote' | 'manual'
  loteId?: string
  equipId?: string
  /** Entrada manual: dia da entrada (AAAA-MM-DD, hoje ou antes). */
  entryDate?: string
  lotCode?: string
  client?: string
  /** Id da categoria do equipamento (Cadastros › Dispositivos). */
  type?: string
  brand?: string
  model?: string
  serial?: string
  quantity?: number
  grade?: Grade
  palletId?: string
  status: StockStatus
  destination?: StockDestination
  /** Observação da reserva ou da saída. */
  note?: string
  exitAt?: string
  history: StockEvent[]
  createdAt: string
}

/** Pallet (DW-0001…): onde os itens ficam guardados. */
export interface Pallet {
  id: string
  code: string
  createdAt: string
  createdBy: StockActor
}

/** Item como as telas mostram (vindo de um lote ou de uma entrada manual). */
export interface StockItem {
  key: string
  source: 'lote' | 'manual'
  loteId?: string
  equipId?: string
  lotCode: string
  client: string
  type: string
  brand: string
  model: string
  serial: string
  grade?: Grade
  quantity: number
  /** Dia em que entrou no estoque (AAAA-MM-DD). */
  entryDate: string
  /** Data e hora da entrada, quando se sabe (lotes). */
  enteredAt?: string
  palletId?: string
  status: StockStatus
  destination?: StockDestination
  note?: string
  exitAt?: string
  /** Do mais antigo ao mais novo, começando pela entrada. */
  history: StockEvent[]
}

export interface ManualEntryInput {
  entryDate: string
  lotCode: string
  client: string
  type: string
  brand: string
  model: string
  serial: string
  quantity: number
  grade?: Grade
}

/**
 * Erros (a tela traduz): notFound = item ou pallet não existe mais; status = a situação mudou
 * (ex.: já saiu); quantity = quantidade fora do que existe; serialTaken = serial já no estoque.
 */
export type StockError = 'notFound' | 'status' | 'quantity' | 'serialTaken' | 'invalid'

export type StockResult<T = void> = { ok: true; value: T } | { ok: false; error: StockError }

export interface EstoqueValue {
  items: StockItem[]
  pallets: Pallet[]
  createPallet: (by: StockActor) => StockResult<Pallet>
  addManual: (input: ManualEntryInput, by: StockActor) => StockResult<StockItem>
  updateManual: (key: string, input: ManualEntryInput, by: StockActor) => StockResult
  /** Põe os itens num pallet (null = tira do pallet). Devolve quantos mudaram. */
  move: (keys: string[], palletId: string | null, by: StockActor) => StockResult<number>
  reserve: (key: string, quantity: number, note: string, by: StockActor) => StockResult
  unreserve: (key: string, by: StockActor) => StockResult
  exit: (key: string, quantity: number, destination: StockDestination, note: string, by: StockActor) => StockResult
}

export const EstoqueContext = createContext<EstoqueValue | null>(null)

export function useEstoque() {
  const value = useContext(EstoqueContext)
  if (!value) throw new Error('useEstoque precisa estar dentro de <EstoqueProvider>')
  return value
}

/** Id do registro de um equipamento de lote. */
export const loteItemKey = (loteId: string, equipId: string) => `lote:${loteId}:${equipId}`

/**
 * Quando o lote passou de Testes + Grade (ou pulou direto para uma etapa depois dela): é a
 * entrada dos equipamentos que não seguem para Limpeza e Fotos no Estoque. Sem = ainda não.
 */
export function stockEntryOf(lote: Lote): StagePeriod | undefined {
  const after = PROCESSING_STAGES.indexOf(STOCK_ENTRY_AFTER)
  return stagePeriods(lote).find((p) => PROCESSING_STAGES.indexOf(p.stage) > after)
}

/** O equipamento vai para o Estoque (não é notebook nem MacBook)? */
export const goesToStock = (category: string) => !FULL_ROUTE_CATEGORIES.includes(category)

/** Texto que identifica o item (serial; sem serial, categoria + marca + modelo). */
export function itemLabel(item: Pick<StockItem, 'serial' | 'brand' | 'model'>, typeName: string) {
  return item.serial || [typeName, item.brand, item.model].filter(Boolean).join(' ')
}
