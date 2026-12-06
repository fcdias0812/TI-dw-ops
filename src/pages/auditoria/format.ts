import type { ChangeItem } from '../../components/ui/ChangeList'
import type { PageId } from '../../config/navigation'
import type { AuditChange, AuditEntry, AuditField, AuditValue } from '../../data/audit-context'
import type { Dictionary } from '../../i18n/locales/pt-BR'
import { fill } from '../../lib/fill'

/** Nome do campo no idioma atual (permissão de módulo = nome do módulo). */
function fieldLabel(field: AuditField, t: Dictionary) {
  if (field.startsWith('perm:')) return t.pages[field.slice(5) as PageId]?.title ?? field
  return t.audit.fields[field as keyof Dictionary['audit']['fields']]
}

/** Valor em poucas palavras, no idioma atual. */
function valueLabel(value: AuditValue, t: Dictionary) {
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
  }
}

/** Linhas "campo: valor" de um lado (antes ou depois). */
export function describeChanges(changes: AuditChange[], side: 'before' | 'after', t: Dictionary): ChangeItem[] {
  return changes.flatMap((c) => {
    const value = c[side]
    return value ? [{ label: fieldLabel(c.field, t), value: valueLabel(value, t) }] : []
  })
}

export function whereLabel(entry: AuditEntry, t: Dictionary) {
  return entry.where === 'sessao' ? t.audit.session : (t.pages[entry.where]?.title ?? entry.where)
}

export function actionLabel(entry: AuditEntry, t: Dictionary) {
  return fill(t.audit.actions[entry.action], { target: entry.target ?? '' })
}
