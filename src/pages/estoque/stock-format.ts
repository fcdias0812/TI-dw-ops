import { PALLET_PREFIX } from '../../config/stock'
import { itemLabel, type StockError, type StockItem } from '../../data/estoque-context'
import type { Dictionary } from '../../i18n/locales/pt-BR'

/** Nome do item nas telas: serial; sem serial, tipo + marca + modelo. */
export const nameOf = (item: StockItem, typeName: (id: string) => string) => itemLabel(item, typeName(item.type))

/** Texto do erro do estoque. */
export const errorText = (t: Dictionary, error: StockError) => t.stock.errors[error]

/** Ainda está no estoque (em estoque ou reservado)? */
export const isIn = (item: StockItem) => item.status !== 'saiu'

export interface SummaryLine {
  key: string
  type: string
  brand: string
  model: string
  label: string
  units: number
}

/**
 * Resumo por tipo + marca + modelo (unidades), do que tem mais para o que tem menos.
 * Usado no pallet e na folha impressa.
 */
export function summarize(items: StockItem[], typeName: (id: string) => string, lang: string): SummaryLine[] {
  const map = new Map<string, SummaryLine>()
  for (const i of items) {
    const key = [i.type, i.brand.trim().toUpperCase(), i.model.trim().toUpperCase()].join('|')
    const line = map.get(key)
    if (line) line.units += i.quantity
    else
      map.set(key, {
        key,
        type: i.type,
        brand: i.brand,
        model: i.model,
        label: [typeName(i.type), i.brand, i.model].filter(Boolean).join(' '),
        units: i.quantity,
      })
  }
  return [...map.values()].sort((a, b) => b.units - a.units || a.label.localeCompare(b.label, lang))
}

/**
 * Código do pallet a partir do que foi bipado: o próprio código (DW-0001) ou o endereço
 * que o QR Code da folha guarda (…/?pallet=DW-0001).
 */
export function palletFromScan(value: string) {
  const v = value.trim()
  const m = /[?&]pallet=([^&#\s]+)/i.exec(v)
  const code = (m ? decodeURIComponent(m[1]) : v).toUpperCase()
  // só o número (12) também vale: DW-0012
  return /^\d+$/.test(code) ? `${PALLET_PREFIX}${code.padStart(4, '0')}` : code
}
