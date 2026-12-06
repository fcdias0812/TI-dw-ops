import type { Tone } from '../components/ui/StatusBadge'

/**
 * Equipamentos conferidos no lote: regras fixas das informações.
 * As categorias e as perguntas de Sim ou Não são cadastradas em
 * Cadastros › Dispositivos (dados em src/data/devices-context.ts).
 * Nomes das informações nas telas em t.devices.fields.<campo> (nos 3 idiomas).
 */

/** Informações de texto, na ordem em que aparecem. */
export const DEVICE_FIELDS = ['oQueE', 'imei', 'serial', 'patrimonio', 'marca', 'modelo'] as const
export type DeviceField = (typeof DEVICE_FIELDS)[number]

/** O serial é a chave do equipamento: toda categoria pede. */
export const ALWAYS_FIELDS: DeviceField[] = ['serial']

/** Obrigatórios quando a categoria pede: serial; IMEI; "O que é?". */
export const REQUIRED_FIELDS: DeviceField[] = ['serial', 'imei', 'oQueE']

/** Informações da planilha do cliente que preenchem o equipamento. */
export const SHEET_FIELDS = ['serial', 'imei', 'patrimonio', 'marca', 'modelo'] as const
export type SheetField = (typeof SHEET_FIELDS)[number]

/** Títulos de coluna que indicam cada informação (para sugerir o mapeamento). */
export const SHEET_FIELD_HINTS: Record<SheetField, RegExp> = {
  serial: /serial|s\/n|\bsn\b|s[eé]rie/i,
  imei: /imei/i,
  patrimonio: /patrim|asset|\btag\b|invent/i,
  marca: /marca|brand|fabricante|manufacturer|make/i,
  modelo: /modelo|model/i,
}

/** Situação do equipamento em relação à lista do cliente. */
export const DEVICE_FLAGS = ['esperado', 'aMais', 'foraRecebimento'] as const
export type DeviceFlag = (typeof DEVICE_FLAGS)[number]

/** Cor da situação: Esperado = sucesso (verde); A mais e Fora do recebimento = atenção (laranja). */
export const FLAG_TONE: Record<DeviceFlag, Tone> = {
  esperado: 'success',
  aMais: 'warning',
  foraRecebimento: 'warning',
}

/** Primeira letra de cada palavra em maiúscula; o resto fica como foi escrito (ex.: "thinkPad t14" → "ThinkPad T14"). */
const capitalizeWords = (s: string) => s.replace(/(^|[\s\-/(])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase())

/**
 * Jeito certo de escrever cada informação, aplicado pelo próprio sistema:
 * serial em maiúsculas; marca só com a primeira letra maiúscula; modelo com
 * cada palavra começando em maiúscula. As outras ficam como foram digitadas.
 */
export function formatDeviceField(field: DeviceField, value: string) {
  const v = value.trim()
  if (field === 'serial') return v.toUpperCase()
  if (field === 'marca') return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase()
  if (field === 'modelo') return capitalizeWords(v)
  return v
}
