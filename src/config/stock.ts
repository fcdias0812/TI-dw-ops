/**
 * ESTOQUE (Operação › Estoque): ativos de TI que não vão para a planilha do Estoque
 * (tudo menos notebook e MacBook) e os pallets onde ficam guardados.
 */

/** Situação do item: em estoque → reservado → saiu (com o destino). */
export const STOCK_STATUSES = ['estoque', 'reservado', 'saiu'] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]

/** Cor de cada situação: disponível = verde, reservado = azul claro (em andamento), saiu = cinza (inativo). */
export const STOCK_STATUS_TONE = { estoque: 'success', reservado: 'info', saiu: 'neutral' } as const

/** Para onde o item foi ao sair do estoque. */
export const STOCK_DESTINATIONS = ['vendido', 'reciclagem', 'reuso', 'destruicao', 'outros'] as const
export type StockDestination = (typeof STOCK_DESTINATIONS)[number]

/** "Outros" pede a observação (o que foi feito). */
export const DESTINATION_NEEDS_NOTE: readonly StockDestination[] = ['outros']

/** Código do pallet: DW- e 4 números (DW-0001). */
export const PALLET_PREFIX = 'DW-'
export const palletCode = (n: number) => `${PALLET_PREFIX}${String(n).padStart(4, '0')}`

/** Número do código (DW-0012 → 12); outro formato = 0. */
export const palletNumber = (code: string) => {
  const m = /^DW-(\d+)$/i.exec(code.trim())
  return m ? Number(m[1]) : 0
}

/** Endereço que o QR Code do pallet abre (a página do pallet no sistema). */
export const palletUrl = (code: string) => `${window.location.origin}/?pallet=${encodeURIComponent(code)}`

/** Quantidade máxima numa entrada manual (evita número digitado errado). */
export const MAX_MANUAL_QUANTITY = 100000

/** Entrada manual: data mais antiga aceita. */
export const MIN_ENTRY_DATE = '2000-01-01'
