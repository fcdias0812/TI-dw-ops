import { usesImei, type DeviceCategory, type DeviceFlag } from '../config/devices'
import type { Equipamento, LoteSheetRow, LoteSpreadsheet } from './lotes-context'

/** Serial/IMEI sem diferença de maiúsculas e espaços (o leitor às vezes manda espaço). */
export const normCode = (s: string | undefined) => (s ?? '').replace(/\s+/g, '').toUpperCase()

/** Tipo da planilha sem diferença de maiúsculas, acentos e espaços nas pontas. */
export const normType = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()

/** Tipos da lista do cliente, na ordem em que aparecem, com quantos itens cada um tem. */
export function sheetTypes(rows: LoteSheetRow[]) {
  const byKey = new Map<string, { type: string; count: number }>()
  for (const r of rows) {
    const key = normType(r.type)
    const item = byKey.get(key)
    if (item) item.count++
    else byKey.set(key, { type: r.type.trim(), count: 1 })
  }
  return Array.from(byKey.values())
}

/** O tipo foi escolhido para o recebimento? */
export function isReceived(sheet: LoteSpreadsheet, type: string) {
  const key = normType(type)
  return sheet.receiveTypes.some((t) => normType(t) === key)
}

/**
 * Procura o dispositivo na lista do cliente pelo serial; nas categorias com
 * IMEI (celulares e tablets), também pelo IMEI.
 */
export function findSheetRow(sheet: LoteSpreadsheet | undefined, value: string, category: DeviceCategory) {
  const v = normCode(value)
  if (!sheet || !v) return undefined
  return (
    sheet.rows.find((r) => normCode(r.serial) === v) ?? (usesImei(category) ? sheet.rows.find((r) => normCode(r.imei) === v) : undefined)
  )
}

/** Situação: na lista e no recebimento = Esperado; fora da lista = A mais; na lista, mas tipo não escolhido = Fora do recebimento. */
export function flagOf(sheet: LoteSpreadsheet | undefined, row: LoteSheetRow | undefined): DeviceFlag | undefined {
  if (!sheet) return undefined
  if (!row) return 'aMais'
  return isReceived(sheet, row.type) ? 'esperado' : 'foraRecebimento'
}

/** Equipamento já conferido no lote com esse serial ou IMEI. */
export function findConferido(equipamentos: Equipamento[] | undefined, value: string) {
  const v = normCode(value)
  if (!v) return undefined
  return equipamentos?.find((e) => normCode(e.info.serial) === v || normCode(e.info.imei) === v)
}
