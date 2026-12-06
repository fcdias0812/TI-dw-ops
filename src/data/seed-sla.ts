import type { WorkSchedule } from '../lib/business-time'
import type { LocalizedName } from './devices-context'
import type { Holiday, SlaSettings, Vacation } from './sla-context'

/**
 * SLA que já vem com o sistema (pode ser alterado em Cadastros › SLA).
 * Metas das etapas: em branco, para o gestor preencher.
 * Feriados: nacionais e do estado de São Paulo (os municipais são dia de
 * trabalho), mais os pontos facultativos em que a empresa não trabalha
 * (Carnaval e Corpus Christi). Datas em relação à Páscoa mudam todo ano.
 */
const n = (pt: string, en: string, zh: string): LocalizedName => ({ 'pt-BR': pt, en, 'zh-TW': zh })

export const SEED_SCHEDULE: WorkSchedule = {
  days: [1, 2, 3, 4, 5],
  start: '08:00',
  end: '17:00',
  breaks: [
    { from: '10:00', to: '10:15' },
    { from: '12:00', to: '13:00' },
    { from: '15:00', to: '15:15' },
  ],
}

const fixed = (id: string, name: LocalizedName, scope: Holiday['scope'], month: number, day: number): Holiday => ({
  id,
  name,
  scope,
  rule: { kind: 'fixed', month, day },
})
const easter = (id: string, name: LocalizedName, scope: Holiday['scope'], offset: number): Holiday => ({
  id,
  name,
  scope,
  rule: { kind: 'easter', offset },
})

export const SEED_HOLIDAYS: Holiday[] = [
  fixed('confraternizacao', n('Confraternização Universal', "New Year's Day", '元旦'), 'nacional', 1, 1),
  easter('carnavalSegunda', n('Carnaval (segunda-feira)', 'Carnival (Monday)', '嘉年華（星期一）'), 'facultativo', -48),
  easter('carnavalTerca', n('Carnaval (terça-feira)', 'Carnival (Tuesday)', '嘉年華（星期二）'), 'facultativo', -47),
  easter('paixao', n('Paixão de Cristo', 'Good Friday', '耶穌受難日'), 'nacional', -2),
  fixed('tiradentes', n('Tiradentes', 'Tiradentes Day', '提拉登特斯日'), 'nacional', 4, 21),
  fixed('trabalho', n('Dia do Trabalho', 'Labour Day', '勞動節'), 'nacional', 5, 1),
  easter('corpusChristi', n('Corpus Christi', 'Corpus Christi', '基督聖體節'), 'facultativo', 60),
  fixed(
    'revolucao1932',
    n('Revolução Constitucionalista de 1932', 'Constitutionalist Revolution of 1932', '1932 年護憲革命紀念日'),
    'estadual',
    7,
    9,
  ),
  fixed('independencia', n('Independência do Brasil', 'Independence Day', '巴西獨立紀念日'), 'nacional', 9, 7),
  fixed('aparecida', n('Nossa Senhora Aparecida', 'Our Lady of Aparecida', '阿帕雷西達聖母日'), 'nacional', 10, 12),
  fixed('finados', n('Finados', "All Souls' Day", '追思節'), 'nacional', 11, 2),
  fixed('republica', n('Proclamação da República', 'Proclamation of the Republic', '共和國宣言日'), 'nacional', 11, 15),
  fixed(
    'consciencia',
    n('Dia Nacional de Zumbi e da Consciência Negra', 'National Day of Zumbi and Black Awareness', '桑比與黑人意識日'),
    'nacional',
    11,
    20,
  ),
  fixed('natal', n('Natal', 'Christmas Day', '聖誕節'), 'nacional', 12, 25),
]

export const SEED_VACATIONS: Vacation[] = [
  {
    id: 'feriasColetivas',
    name: n('Férias coletivas', 'Company vacation', '公司集體休假'),
    rule: { kind: 'yearly', fromMonth: 12, fromDay: 21, toMonth: 1, toDay: 3 },
  },
]

export const SEED_SLA: SlaSettings = {
  targets: {},
  globalMode: 'sum',
  schedule: SEED_SCHEDULE,
  holidays: SEED_HOLIDAYS,
  vacations: SEED_VACATIONS,
}
