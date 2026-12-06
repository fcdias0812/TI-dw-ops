import { SSD_QUESTION, type DeviceField } from '../config/devices'
import type { DeviceQuestion, DeviceType, LocalizedName } from './devices-context'

/**
 * Dispositivos e perguntas que já vêm com o sistema (podem ser alterados em
 * Cadastros › Dispositivos). Os ids não mudam: os equipamentos conferidos
 * guardam a categoria e as respostas por eles.
 */
const n = (pt: string, en: string, zh: string): LocalizedName => ({ 'pt-BR': pt, en, 'zh-TW': zh })

/** Serial da BIOS diferente da tampa: a etiqueta com o serial certo foi colada? */
const ETIQUETA: DeviceQuestion = {
  id: 'etiquetaColada',
  text: n(
    'A etiqueta com o serial correto foi colada na tampa?',
    'Was a label with the correct serial stuck on the cover?',
    '是否已在背蓋貼上正確序號的標籤？',
  ),
  dependsOn: { questionId: 'serialBiosConfere', when: false },
}

/** Componentes: começam em Sim; Não = "Sem SSD" / "Sem RAM". */
const COMPONENTS: DeviceQuestion[] = [
  { id: SSD_QUESTION, text: n('Tem SSD?', 'Has an SSD?', '有 SSD？'), component: n('SSD', 'SSD', 'SSD') },
  { id: 'temRam', text: n('Tem memória RAM?', 'Has RAM?', '有記憶體（RAM）？'), component: n('RAM', 'RAM', 'RAM') },
]

export const SEED_QUESTIONS: DeviceQuestion[] = [
  { id: 'liga', text: n('Liga?', 'Powers on?', '可以開機？') },
  {
    id: 'senhaBios',
    text: n('Senha na BIOS?', 'BIOS password?', 'BIOS 有密碼？'),
    dependsOn: { questionId: 'liga', when: true },
    block: n('BIOS', 'BIOS', 'BIOS'),
  },
  {
    id: 'serialBiosConfere',
    text: n('Serial da BIOS confere com a tampa traseira?', 'Does the BIOS serial match the back cover?', 'BIOS 序號與背蓋上的相符？'),
    dependsOn: { questionId: 'senhaBios', when: false },
  },
  ETIQUETA,
  { id: 'modoAhci', text: n('Modo AHCI?', 'AHCI mode?', 'AHCI 模式？'), dependsOn: { questionId: 'senhaBios', when: false } },
  {
    id: 'secureBootDesativado',
    text: n('Secure Boot desativado?', 'Secure Boot disabled?', 'Secure Boot 已停用？'),
    dependsOn: { questionId: 'senhaBios', when: false },
  },
  {
    id: 'autopilot',
    text: n('Tem Autopilot?', 'Has Autopilot?', '有 Autopilot？'),
    dependsOn: { questionId: 'liga', when: true },
    block: n('Autopilot', 'Autopilot', 'Autopilot'),
  },
  {
    id: 'serialSistemaConfere',
    text: n('Serial do sistema confere com a tampa traseira?', 'Does the system serial match the back cover?', '系統序號與背蓋上的相符？'),
    dependsOn: { questionId: 'liga', when: true },
  },
  {
    id: 'bloqueioIcloud',
    text: n('Tem bloqueio iCloud?', 'iCloud locked?', '有 iCloud 鎖定？'),
    dependsOn: { questionId: 'liga', when: true },
    block: n('iCloud', 'iCloud', 'iCloud'),
  },
  // fora de todas as categorias por enquanto (não é verificado); continua na lista para voltar quando precisar
  { id: 'mdm', text: n('Tem MDM?', 'Has MDM?', '有 MDM？'), dependsOn: { questionId: 'liga', when: true }, block: n('MDM', 'MDM', 'MDM') },
  ...COMPONENTS,
]

const BASIC: DeviceField[] = ['serial', 'patrimonio', 'marca', 'modelo']
const PHONE: DeviceField[] = ['imei', ...BASIC]

const type = (id: string, name: LocalizedName, fields: DeviceField[], questions: string[] = []): DeviceType => ({
  id,
  name,
  fields,
  questions,
  active: true,
})

export const SEED_TYPES: DeviceType[] = [
  type('notebook', n('Notebook', 'Laptop', '筆記型電腦'), BASIC, [
    'liga',
    'senhaBios',
    'serialBiosConfere',
    'etiquetaColada',
    'modoAhci',
    'secureBootDesativado',
    'autopilot',
    SSD_QUESTION,
    'temRam',
  ]),
  type('macbook', n('Macbook', 'MacBook', 'MacBook'), BASIC, ['liga', 'serialSistemaConfere', 'bloqueioIcloud', SSD_QUESTION, 'temRam']),
  type('celular', n('Celular', 'Phone', '手機'), PHONE, ['liga']),
  type('iphone', n('iPhone', 'iPhone', 'iPhone'), PHONE, ['liga', 'bloqueioIcloud']),
  type('tabletAndroid', n('Tablet Android', 'Android tablet', 'Android 平板'), PHONE, ['liga']),
  type('ipad', n('iPad', 'iPad', 'iPad'), PHONE, ['liga', 'bloqueioIcloud']),
  type('monitor', n('Monitor', 'Monitor', '螢幕'), BASIC),
  type('dock', n('Dock', 'Dock', '擴充基座'), BASIC),
  type('carregador', n('Carregador', 'Charger', '充電器'), BASIC),
  type('teclado', n('Teclado', 'Keyboard', '鍵盤'), BASIC),
  type('mouse', n('Mouse', 'Mouse', '滑鼠'), BASIC),
  type('fone', n('Fone', 'Earphones', '耳機'), BASIC),
  type('headphone', n('Headphone', 'Headphones', '頭戴式耳機'), BASIC),
  type('headset', n('Headset', 'Headset', '耳麥'), BASIC),
  type('outros', n('Outros', 'Other', '其他'), ['oQueE', ...BASIC]),
]

/* ---------- atualização dos cadastros já gravados no navegador ---------- */

/** Versão dos dispositivos que vêm com o sistema. Sobe quando o padrão muda e precisa chegar a quem já usa. */
export const DEVICES_SEED_VERSION = 2

const STORE = { types: 'dwops.deviceTypes', questions: 'dwops.deviceQuestions', version: 'dwops.devicesSeed' }

/**
 * Versão 2: sem "Liga?" as outras verificações não aparecem; etiqueta com o
 * serial certo quando a BIOS não confere; MDM fora das categorias; componentes
 * SSD e RAM no Notebook e no Macbook. Só mexe no que ainda está como veio do
 * sistema (o que a empresa mudou fica como está) e roda uma vez.
 */
function toVersion2(types: DeviceType[], questions: DeviceQuestion[]) {
  const has = (id: string) => questions.some((q) => q.id === id)
  let qs = questions.map((q) =>
    ['senhaBios', 'autopilot', 'serialSistemaConfere', 'bloqueioIcloud', 'mdm'].includes(q.id) && !q.dependsOn && has('liga')
      ? { ...q, dependsOn: { questionId: 'liga', when: true } }
      : q,
  )
  if (!has(ETIQUETA.id) && has('serialBiosConfere')) {
    const at = qs.findIndex((q) => q.id === 'serialBiosConfere') + 1
    qs = [...qs.slice(0, at), ETIQUETA, ...qs.slice(at)]
  }
  for (const c of COMPONENTS) if (!has(c.id)) qs = [...qs, c]
  const ts = types.map((tp) => {
    let list = tp.questions.filter((id) => id !== 'mdm')
    if (list.includes('serialBiosConfere') && !list.includes(ETIQUETA.id)) list = [...list, ETIQUETA.id]
    if (tp.id === 'notebook' || tp.id === 'macbook') for (const c of COMPONENTS) if (!list.includes(c.id)) list = [...list, c.id]
    return list === tp.questions ? tp : { ...tp, questions: list }
  })
  return { types: ts, questions: qs }
}

/** Leva os cadastros gravados para a versão atual. Chamada antes de ler (DevicesProvider). */
export function upgradeStoredDevices() {
  try {
    const savedTypes = localStorage.getItem(STORE.types)
    const savedQuestions = localStorage.getItem(STORE.questions)
    const version = Number(localStorage.getItem(STORE.version) ?? '1')
    // sem nada gravado: o padrão já é o atual
    if (savedTypes === null && savedQuestions === null) {
      localStorage.setItem(STORE.version, String(DEVICES_SEED_VERSION))
      return
    }
    if (version >= DEVICES_SEED_VERSION) return
    const types: DeviceType[] = savedTypes ? JSON.parse(savedTypes) : SEED_TYPES
    const questions: DeviceQuestion[] = savedQuestions ? JSON.parse(savedQuestions) : SEED_QUESTIONS
    const next = toVersion2(types, questions)
    localStorage.setItem(STORE.types, JSON.stringify(next.types))
    localStorage.setItem(STORE.questions, JSON.stringify(next.questions))
    localStorage.setItem(STORE.version, String(DEVICES_SEED_VERSION))
  } catch {
    /* navegador sem armazenamento: segue com o que tiver */
  }
}
