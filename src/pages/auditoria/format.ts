import type { ChangeItem } from '../../components/ui/ChangeList'
import type { PageId } from '../../config/navigation'
import type { CargoAction } from '../../config/permissions'
import type { ProcessingStage } from '../../config/processing'
import type { AuditChange, AuditEntry, AuditField, AuditValue, MappingItem } from '../../data/audit-context'
import { nameIn, type LocalizedName } from '../../data/devices-context'
import { dateOnly } from '../../data/lotes-context'
import { SEED_QUESTIONS, SEED_TYPES } from '../../data/seed-devices'
import type { SlaTarget } from '../../data/sla-context'
import type { I18nValue } from '../../i18n/context'
import type { Dictionary } from '../../i18n/locales/pt-BR'
import { formatElapsed } from '../../lib/elapsed'
import { fill } from '../../lib/fill'
import { describeHoliday, describeVacation } from '../sla/describe'

/** Nome do campo no idioma atual (permissão de módulo = nome do módulo). */
function fieldLabel(field: AuditField, t: Dictionary) {
  if (field.startsWith('perm:')) return t.pages[field.slice(5) as PageId]?.title ?? field
  if (field.startsWith('act:')) return t.cargos.actions[field.slice(4) as CargoAction]?.title ?? field
  if (field.startsWith('sla:')) return fill(t.audit.slaTargetOf, { stage: t.lotes.stages[field.slice(4) as ProcessingStage] ?? field })
  return t.audit.fields[field as keyof Dictionary['audit']['fields']]
}

/** Idioma, datas e números no formato do idioma atual (do useI18n). */
type DateFormats = Pick<I18nValue, 'formatDateTime' | 'formatDate' | 'formatNumber' | 'formatDayMonth' | 'weekdayName' | 'lang'>

/** Segunda a domingo (0 = domingo vai para o fim). */
const weekOrder = (d: number) => (d === 0 ? 7 : d)

const targetLabel = (target: SlaTarget, t: Dictionary, fmt: DateFormats) =>
  `${fmt.formatNumber(target.value)} ${
    target.unit === 'hours' ? (target.value === 1 ? t.sla.unitHourOne : t.sla.unitHours) : target.value === 1 ? t.sla.unitDayOne : t.sla.unitDays
  }`

// registros antigos guardavam só o id da categoria ou da pergunta (as que vinham com o sistema)
const seedTypeName = (id: string) => SEED_TYPES.find((x) => x.id === id)?.name
const seedQuestionText = (id: string) => SEED_QUESTIONS.find((x) => x.id === id)?.text

/** "A = Serial, F = Observação (PT)": coluna e o que vai nela, com o idioma quando é traduzido. */
function mappingLabel(items: MappingItem[], t: Dictionary) {
  return items
    .map((m) => fill(t.audit.mappingItem, { column: m.column, data: t.sheets.data[m.data] ?? m.data }) + (m.lang ? ` (${t.languages[m.lang]})` : ''))
    .join(', ')
}

/** Valor em poucas palavras, no idioma atual. */
function valueLabel(value: AuditValue, t: Dictionary, fmt: DateFormats): string {
  const tr = (name: LocalizedName | undefined, fallback: string) => nameIn(name, fmt.lang) || fallback
  switch (value.t) {
    case 'text':
      return value.v
    case 'cargo':
      return value.name ?? (value.builtin ? t.roles[value.builtin] : '')
    case 'category':
      return value.name ?? (value.builtin ? t.clientCategories[value.builtin] : '')
    case 'active':
      return value.v ? t.audit.active : t.audit.inactive
    case 'access':
      return t.access[value.v]
    case 'allowed':
      return value.v ? t.audit.allowed : t.audit.notAllowed
    case 'password':
      return value.v === 'old' ? t.audit.passwordOld : t.audit.passwordNew
    case 'presets':
      return value.v.length === 0
        ? t.audit.noPresets
        : value.v
            .map((p, i) =>
              fill(t.audit.presetItem, {
                n: String(i + 1),
                name: p.stage ? fill(t.audit.presetWithStage, { name: p.name, stage: t.lotes.stages[p.stage] ?? p.stage }) : p.name,
                columns:
                  (Array.isArray(p.columns) ? p.columns.join(', ') : String(p.columns)) +
                  (p.mapping && p.mapping.length > 0 ? fill(t.audit.presetMapping, { mapping: mappingLabel(p.mapping, t) }) : ''),
              }),
            )
            .join('; ')
    case 'mapping':
      return value.v.length === 0 ? t.audit.emptyList : mappingLabel(value.v, t)
    case 'file':
      return fill(t.audit.fileItem, { name: value.name, date: fmt.formatDateTime(new Date(value.at)) })
    case 'date':
      return fmt.formatDate(dateOnly(value.v))
    case 'list':
      return value.v.length === 0 ? t.audit.emptyList : value.v.join(', ')
    case 'device':
      return tr(value.name ?? seedTypeName(value.v), value.v)
    case 'flag':
      return t.devices.flags[value.v]
    case 'checks': {
      const items = Object.entries(value.v)
      return items.length === 0
        ? t.audit.emptyList
        : items
            .map(([k, v]) => `${tr(value.labels?.[k] ?? seedQuestionText(k), k)} ${v ? t.common.yes : t.common.no}`)
            .join('; ')
    }
    case 'names':
      return tr(value.v, '')
    case 'namesList':
      return value.v.length === 0 ? t.audit.emptyList : value.v.map((n) => tr(n, '')).join(', ')
    case 'deviceFields':
      return value.v.map((f) => t.devices.fields[f]).join(', ')
    case 'dependsOn':
      return fill(t.audit.dependsOnItem, { question: tr(value.question, ''), answer: value.when ? t.common.yes : t.common.no })
    case 'target':
      return value.v ? targetLabel(value.v, t, fmt) : t.sla.noTarget
    case 'globalTarget':
      return value.mode === 'fixed' && value.fixed
        ? `${t.sla.globalFixed}: ${targetLabel(value.fixed, t, fmt)}`
        : t.sla.globalSum
    case 'weekdays':
      return value.v.length === 0
        ? t.audit.emptyList
        : [...value.v].sort((a, b) => weekOrder(a) - weekOrder(b)).map(fmt.weekdayName).join(', ')
    case 'holidayRule':
      return describeHoliday(value.v, t, fmt)
    case 'vacationRule':
      return describeVacation(value.v, t, fmt)
    case 'holidayScope':
      return t.sla.scopes[value.v]
    case 'stage':
      return value.v === 'finished' ? t.audit.stageFinished : t.lotes.stages[value.v]
    case 'stages':
      return value.v.map((s) => t.lotes.stages[s]).join(', ')
    case 'doc': {
      const owner = value.device ? fill(t.docs.auditDevice, { serial: value.device }) : t.docs.auditPending
      return `${value.name} → ${owner}${value.host ? ' ' + fill(t.docs.auditHost, { serial: value.host }) : ''}`
    }
    case 'os':
      return `${value.ok ? t.os.ok : t.os.failed}${value.note ? ` (${value.note})` : ''}`
    case 'timer':
      return `${value.serial} · ${t.lotes.stages[value.stage]}${value.ms !== undefined ? ` · ${formatElapsed(value.ms)}` : ''}`
    case 'photo':
      return fill(t.photos.auditValue, { serial: value.serial, slot: String(value.slot), date: fmt.formatDateTime(new Date(value.at)) })
    case 'stockStatus':
      return value.destination
        ? `${t.stock.statuses[value.v]} (${t.stock.destinations[value.destination]})`
        : t.stock.statuses[value.v]
    case 'number':
      return fmt.formatNumber(value.v)
  }
}

/** Linhas "campo: valor" de um lado (antes ou depois). */
export function describeChanges(
  changes: AuditChange[],
  side: 'before' | 'after',
  t: Dictionary,
  fmt: DateFormats,
): ChangeItem[] {
  return changes.flatMap((c) => {
    const value = c[side]
    return value ? [{ label: fieldLabel(c.field, t), value: valueLabel(value, t, fmt) }] : []
  })
}

export function whereLabel(entry: AuditEntry, t: Dictionary) {
  return entry.where === 'sessao' ? t.audit.session : (t.pages[entry.where]?.title ?? entry.where)
}

export function actionLabel(entry: AuditEntry, t: Dictionary) {
  return fill(t.audit.actions[entry.action], { target: entry.target ?? '' })
}
