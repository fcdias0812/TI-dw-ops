import type { ChangeItem } from '../../components/ui/ChangeList'
import type { PageId } from '../../config/navigation'
import type { AuditChange, AuditEntry, AuditField, AuditValue } from '../../data/audit-context'
import { nameIn, type LocalizedName } from '../../data/devices-context'
import { dateOnly } from '../../data/lotes-context'
import { SEED_QUESTIONS, SEED_TYPES } from '../../data/seed-devices'
import type { I18nValue } from '../../i18n/context'
import type { Dictionary } from '../../i18n/locales/pt-BR'
import { fill } from '../../lib/fill'

/** Nome do campo no idioma atual (permissão de módulo = nome do módulo). */
function fieldLabel(field: AuditField, t: Dictionary) {
  if (field.startsWith('perm:')) return t.pages[field.slice(5) as PageId]?.title ?? field
  return t.audit.fields[field as keyof Dictionary['audit']['fields']]
}

/** Idioma e datas no formato do idioma atual (do useI18n). */
type DateFormats = Pick<I18nValue, 'formatDateTime' | 'formatDate' | 'lang'>

// registros antigos guardavam só o id da categoria ou da pergunta (as que vinham com o sistema)
const seedTypeName = (id: string) => SEED_TYPES.find((x) => x.id === id)?.name
const seedQuestionText = (id: string) => SEED_QUESTIONS.find((x) => x.id === id)?.text

/** Valor em poucas palavras, no idioma atual. */
function valueLabel(value: AuditValue, t: Dictionary, fmt: DateFormats) {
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
    case 'password':
      return value.v === 'old' ? t.audit.passwordOld : t.audit.passwordNew
    case 'presets':
      return value.v.length === 0
        ? t.audit.noPresets
        : value.v
            .map((p, i) =>
              fill(t.audit.presetItem, {
                n: String(i + 1),
                name: p.name,
                columns: Array.isArray(p.columns) ? p.columns.join(', ') : String(p.columns),
              }),
            )
            .join('; ')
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
