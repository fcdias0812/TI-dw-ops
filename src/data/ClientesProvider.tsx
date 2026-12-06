import { useMemo, type ReactNode } from 'react'
import { useI18n } from '../i18n/context'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { ClientesContext, type ClientCategory, type Cliente, type ClientesValue } from './clientes-context'
import { SEED_CATEGORIES } from './seed-clientes'

const seedCategories = (): ClientCategory[] => SEED_CATEGORIES.map((id) => ({ id, name: null, builtin: id }))

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/**
 * PROTÓTIPO: clientes e categorias guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda — as telas continuam iguais.
 * Toda mudança é registrada na auditoria.
 */
export function ClientesProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const { record } = useAudit()
  const [clientes, setClientes] = usePersistentState<Cliente[]>('dwops.clientes', [])
  const [categories, setCategories] = usePersistentState<ClientCategory[]>('dwops.clientCategories', seedCategories())

  const value = useMemo<ClientesValue>(() => {
    const find = (id: string) => clientes.find((c) => c.id === id)
    const nameTaken = (name: string, exceptId?: string) =>
      clientes.some((c) => c.id !== exceptId && plain(c.name) === plain(name))
    const patch = (id: string, changes: Partial<Cliente>) =>
      setClientes((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)))

    const labelOf = (c: ClientCategory) => c.name ?? (c.builtin ? t.clientCategories[c.builtin] : c.id)
    const categoryLabel = (id: string) => {
      const c = categories.find((x) => x.id === id)
      return c ? labelOf(c) : id
    }
    // valores como estão agora, para a auditoria
    const text = (v: string): AuditValue => ({ t: 'text', v })
    const category = (id: string): AuditValue => {
      const c = categories.find((x) => x.id === id)
      return { t: 'category', name: c ? c.name : id, builtin: c?.builtin }
    }
    const snapshot = (c: Cliente, side: 'before' | 'after'): AuditChange[] => [
      { field: 'name', [side]: text(c.name) },
      { field: 'category', [side]: category(c.categoryId) },
    ]

    return {
      clientes,
      categories,
      categoryLabel,

      create(input) {
        if (nameTaken(input.name)) return { ok: false, error: 'nameTaken' }
        const cliente: Cliente = {
          id: crypto.randomUUID(),
          name: input.name.trim(),
          categoryId: input.categoryId,
          active: true,
          createdAt: new Date().toISOString(),
        }
        setClientes((prev) => [...prev, cliente])
        record({ where: 'clientes', action: 'clientCreate', target: cliente.name, changes: snapshot(cliente, 'after') })
        return { ok: true, value: cliente }
      },

      rename(id, name) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (nameTaken(name, id)) return { ok: false, error: 'nameTaken' }
        const next = name.trim()
        if (next === current.name) return { ok: true, value: undefined }
        patch(id, { name: next })
        record({
          where: 'clientes',
          action: 'clientUpdate',
          target: current.name,
          changes: [{ field: 'name', before: text(current.name), after: text(next) }],
        })
        return { ok: true, value: undefined }
      },

      setCategory(id, categoryId) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (current.categoryId === categoryId) return { ok: true, value: undefined }
        patch(id, { categoryId })
        record({
          where: 'clientes',
          action: 'clientCategory',
          target: current.name,
          changes: [{ field: 'category', before: category(current.categoryId), after: category(categoryId) }],
        })
        return { ok: true, value: undefined }
      },

      setActive(id, active) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (current.active === active) return { ok: true, value: undefined }
        patch(id, { active })
        record({
          where: 'clientes',
          action: active ? 'clientActivate' : 'clientDeactivate',
          target: current.name,
          changes: [{ field: 'status', before: { t: 'active', v: current.active }, after: { t: 'active', v: active } }],
        })
        return { ok: true, value: undefined }
      },

      remove(id) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        setClientes((prev) => prev.filter((c) => c.id !== id))
        record({ where: 'clientes', action: 'clientDelete', target: current.name, changes: snapshot(current, 'before') })
        return { ok: true, value: undefined }
      },

      renameCategory(id, name) {
        const current = categories.find((c) => c.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        if (categories.some((c) => c.id !== id && plain(labelOf(c)) === plain(name))) return { ok: false, error: 'nameTaken' }
        const typed = name.trim()
        // digitou o nome traduzido de sempre: continua traduzido nos 3 idiomas
        const builtinLabel = current.builtin ? t.clientCategories[current.builtin] : null
        const next = typed === builtinLabel ? null : typed
        if (next === current.name) return { ok: true, value: undefined }
        const before = labelOf(current)
        const after = labelOf({ ...current, name: next })
        setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name: next } : c)))
        if (before !== after) {
          record({
            where: 'categoriasClientes',
            action: 'categoryUpdate',
            target: before,
            changes: [{ field: 'name', before: text(before), after: text(after) }],
          })
        }
        return { ok: true, value: undefined }
      },
    }
  }, [clientes, categories, setClientes, setCategories, record, t])

  return <ClientesContext.Provider value={value}>{children}</ClientesContext.Provider>
}
