import type { Tone } from '../components/ui/StatusBadge'

/**
 * Equipamentos conferidos no lote: categorias e as informações de cada uma.
 * Nomes nas telas em t.devices.categories.<id>, t.devices.fields.<campo> e
 * t.devices.checks.<pergunta> (nos 3 idiomas).
 */
export const DEVICE_CATEGORIES = [
  'notebook',
  'macbook',
  'celular',
  'iphone',
  'tabletAndroid',
  'ipad',
  'monitor',
  'dock',
  'carregador',
  'teclado',
  'mouse',
  'fone',
  'headphone',
  'headset',
  'outros',
] as const
export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number]

/** Informações de texto, na ordem em que aparecem. */
export type DeviceField = 'oQueE' | 'imei' | 'serial' | 'patrimonio' | 'marca' | 'modelo'

/** Perguntas de Sim ou Não. */
export type DeviceCheck =
  'liga' | 'senhaBios' | 'serialBiosConfere' | 'modoAhci' | 'secureBootDesativado' | 'autopilot' | 'serialSistemaConfere' | 'bloqueioIcloud'

interface DeviceSpec {
  fields: DeviceField[]
  checks: DeviceCheck[]
}

const BASIC: DeviceField[] = ['serial', 'patrimonio', 'marca', 'modelo']
const PHONE: DeviceField[] = ['imei', ...BASIC]

const ANDROID: DeviceSpec = { fields: PHONE, checks: ['liga'] }
const APPLE_MOBILE: DeviceSpec = { fields: PHONE, checks: ['liga', 'bloqueioIcloud'] }
const ACCESSORY: DeviceSpec = { fields: BASIC, checks: [] }

export const DEVICE_SPECS: Record<DeviceCategory, DeviceSpec> = {
  notebook: {
    fields: BASIC,
    checks: ['liga', 'senhaBios', 'serialBiosConfere', 'modoAhci', 'secureBootDesativado', 'autopilot'],
  },
  macbook: { fields: BASIC, checks: ['liga', 'serialSistemaConfere', 'bloqueioIcloud'] },
  celular: ANDROID,
  iphone: APPLE_MOBILE,
  tabletAndroid: ANDROID,
  ipad: APPLE_MOBILE,
  monitor: ACCESSORY,
  dock: ACCESSORY,
  carregador: ACCESSORY,
  teclado: ACCESSORY,
  mouse: ACCESSORY,
  fone: ACCESSORY,
  headphone: ACCESSORY,
  headset: ACCESSORY,
  outros: { fields: ['oQueE', ...BASIC], checks: [] },
}

/** Pergunta que só aparece conforme a resposta de outra (ex.: só quando o notebook não tem senha na BIOS). */
export const CHECK_DEPENDS_ON: Partial<Record<DeviceCheck, { check: DeviceCheck; when: boolean }>> = {
  serialBiosConfere: { check: 'senhaBios', when: false },
  modoAhci: { check: 'senhaBios', when: false },
  secureBootDesativado: { check: 'senhaBios', when: false },
}

/** Obrigatórios: categoria e serial; IMEI nos celulares/tablets; "O que é?" em Outros. */
export const REQUIRED_FIELDS: DeviceField[] = ['serial', 'imei', 'oQueE']

/** Categorias em que o campo de bipar aceita também o IMEI. */
export const usesImei = (category: DeviceCategory) => DEVICE_SPECS[category].fields.includes('imei')

/** Perguntas que aparecem agora, conforme as respostas (ex.: Modo AHCI só sem senha na BIOS; sem resposta = Não). */
export function visibleChecks(category: DeviceCategory, answers: Partial<Record<DeviceCheck, boolean>>) {
  return DEVICE_SPECS[category].checks.filter((c) => {
    const dep = CHECK_DEPENDS_ON[c]
    return !dep || (answers[dep.check] === true) === dep.when
  })
}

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
