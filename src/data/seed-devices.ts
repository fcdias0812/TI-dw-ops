import type { DeviceField } from '../config/devices'
import type { DeviceQuestion, DeviceType, LocalizedName } from './devices-context'

/**
 * Dispositivos e perguntas que já vêm com o sistema (podem ser alterados em
 * Cadastros › Dispositivos). Os ids não mudam: os equipamentos conferidos
 * guardam a categoria e as respostas por eles.
 */
const n = (pt: string, en: string, zh: string): LocalizedName => ({ 'pt-BR': pt, en, 'zh-TW': zh })

export const SEED_QUESTIONS: DeviceQuestion[] = [
  { id: 'liga', text: n('Liga?', 'Powers on?', '可以開機？') },
  { id: 'senhaBios', text: n('Senha na BIOS?', 'BIOS password?', 'BIOS 有密碼？'), block: n('BIOS', 'BIOS', 'BIOS') },
  {
    id: 'serialBiosConfere',
    text: n('Serial da BIOS confere com a tampa traseira?', 'Does the BIOS serial match the back cover?', 'BIOS 序號與背蓋上的相符？'),
    dependsOn: { questionId: 'senhaBios', when: false },
  },
  { id: 'modoAhci', text: n('Modo AHCI?', 'AHCI mode?', 'AHCI 模式？'), dependsOn: { questionId: 'senhaBios', when: false } },
  {
    id: 'secureBootDesativado',
    text: n('Secure Boot desativado?', 'Secure Boot disabled?', 'Secure Boot 已停用？'),
    dependsOn: { questionId: 'senhaBios', when: false },
  },
  { id: 'autopilot', text: n('Tem Autopilot?', 'Has Autopilot?', '有 Autopilot？'), block: n('Autopilot', 'Autopilot', 'Autopilot') },
  {
    id: 'serialSistemaConfere',
    text: n('Serial do sistema confere com a tampa traseira?', 'Does the system serial match the back cover?', '系統序號與背蓋上的相符？'),
  },
  { id: 'bloqueioIcloud', text: n('Tem bloqueio iCloud?', 'iCloud locked?', '有 iCloud 鎖定？'), block: n('iCloud', 'iCloud', 'iCloud') },
  { id: 'mdm', text: n('Tem MDM?', 'Has MDM?', '有 MDM？'), block: n('MDM', 'MDM', 'MDM') },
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
    'modoAhci',
    'secureBootDesativado',
    'autopilot',
    'mdm',
  ]),
  type('macbook', n('Macbook', 'MacBook', 'MacBook'), BASIC, ['liga', 'serialSistemaConfere', 'bloqueioIcloud', 'mdm']),
  type('celular', n('Celular', 'Phone', '手機'), PHONE, ['liga', 'mdm']),
  type('iphone', n('iPhone', 'iPhone', 'iPhone'), PHONE, ['liga', 'bloqueioIcloud', 'mdm']),
  type('tabletAndroid', n('Tablet Android', 'Android tablet', 'Android 平板'), PHONE, ['liga', 'mdm']),
  type('ipad', n('iPad', 'iPad', 'iPad'), PHONE, ['liga', 'bloqueioIcloud', 'mdm']),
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
