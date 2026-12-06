import type { Tone } from '../components/ui/StatusBadge'

/**
 * Equipamentos conferidos no lote: regras fixas das informações.
 * As categorias e as perguntas de Sim ou Não são cadastradas em
 * Cadastros › Dispositivos (dados em src/data/devices-context.ts).
 * Nomes das informações nas telas em t.devices.fields.<campo> (nos 3 idiomas).
 */

/** Informações de texto, na ordem em que aparecem. */
/**
 * Pergunta "Tem SSD?" (componente). Equipamento com resposta Não não entra na
 * conta dos documentos de sanitização: não tem disco para apagar.
 */
export const SSD_QUESTION = 'temSsd'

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
/** Grafia oficial de marcas e linhas de notebook conhecidas (comparação sem diferença de maiúsculas). */
const KNOWN_WORDS = [
  'HP', 'LG', 'MSI', 'ASUS', 'XPS', 'ThinkPad', 'ThinkBook', 'ThinkCentre', 'IdeaPad', 'IdeaCentre', 'EliteBook', 'ProBook', 'ZBook',
  'EliteDesk', 'ProDesk', 'MacBook', 'iMac', 'iPad', 'iPhone', 'OptiPlex', 'ExpertBook', 'VivoBook', 'ZenBook', 'TravelMate', 'ROG', 'TUF',
  'SSD', 'HDD', 'NVMe', 'USB', 'AMD',
]
const KNOWN = new Map(KNOWN_WORDS.map((w) => [w.toLowerCase(), w]))

/**
 * Cada palavra como deve ser: grafia conhecida (ThinkPad, XPS); com número,
 * em maiúsculas (T14, G8); as outras com só a primeira letra maiúscula
 * (LATIude → Latitude).
 */
const formatWords = (s: string) =>
  s
    .split(/\s+/)
    .map((w) => KNOWN.get(w.toLowerCase()) ?? (/\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')

/**
 * Jeito certo de escrever cada informação, aplicado pelo próprio sistema:
 * serial em maiúsculas; marca e modelo com cada palavra começando em
 * maiúscula e o resto em minúsculas, menos as grafias conhecidas (HP,
 * ThinkPad) e as palavras com número (T14). As outras ficam como foram digitadas.
 */
export function formatDeviceField(field: DeviceField, value: string) {
  const v = value.trim()
  if (field === 'serial') return v.toUpperCase()
  if (field === 'marca' || field === 'modelo') return formatWords(v)
  return v
}
