import { useMemo, type ReactNode } from 'react'
import { normalizeRoute, sameRoute } from '../config/processing'
import { useI18n } from '../i18n/context'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import {
  ClientesContext,
  categoryStages,
  type CategoryPreset,
  type ClientCategory,
  type Cliente,
  type ClientesValue,
} from './clientes-context'
import { SEED_CATEGORIES } from './seed-clientes'

const CATEGORIES_KEY = 'dwops.clientCategories'
/** Teste de folga: depois de gravar, ainda precisa caber ~1 milhão de caracteres (auditoria e demais dados). */
const RESERVE_KEY = 'dwops.__reserve'
const RESERVE_CHARS = 1_000_000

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
  const [categories, setCategories] = usePersistentState<ClientCategory[]>(CATEGORIES_KEY, seedCategories())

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

      // os lotes ficam num provedor de dentro: o LotesProvider troca esta conferência
      inUse: () => false,

      remove(id) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        setClientes((prev) => prev.filter((c) => c.id !== id))
        record({ where: 'clientes', action: 'clientDelete', target: current.name, changes: snapshot(current, 'before') })
        return { ok: true, value: undefined }
      },

      updateCategory(id, input) {
        const current = categories.find((c) => c.id === id)
        if (!current) return { ok: false, error: 'notFound' }
        const name = input.name
        // nome igual ao atual não é "repetido" (evita travar o salvar se duas já colidiam por tradução)
        const sameName = plain(name) === plain(labelOf(current))
        if (!sameName && categories.some((c) => c.id !== id && plain(labelOf(c)) === plain(name))) {
          return { ok: false, error: 'nameTaken' }
        }
        const typed = name.trim()
        // digitou o nome traduzido de sempre: continua traduzido nos 3 idiomas
        const builtinLabel = current.builtin ? t.clientCategories[current.builtin] : null
        const nextName = typed === builtinLabel ? null : typed
        const stages = normalizeRoute(input.stages)
        const next: ClientCategory = { ...current, name: nextName, template: input.template, presets: input.presets, stages }

        // auditoria: só o que mudou, em poucas palavras
        const changes: AuditChange[] = []
        const before = labelOf(current)
        const after = labelOf(next)
        if (before !== after) changes.push({ field: 'name', before: text(before), after: text(after) })
        const tb = current.template
        const ta = next.template
        if (tb?.importedAt !== ta?.importedAt) {
          const file = (tp: typeof tb): AuditValue | undefined =>
            tp ? { t: 'file', name: tp.fileName, at: tp.importedAt } : undefined
          changes.push({ field: 'template', before: file(tb), after: file(ta) })
        }
        if (tb?.workSheet !== ta?.workSheet) {
          changes.push({ field: 'workSheet', before: tb ? text(tb.workSheet) : undefined, after: ta ? text(ta.workSheet) : undefined })
        }
        if (tb?.headerRow !== ta?.headerRow) {
          changes.push({
            field: 'headerRow',
            before: tb ? text(String(tb.headerRow)) : undefined,
            after: ta ? text(String(ta.headerRow)) : undefined,
          })
        }
        const presetSummary = (list: CategoryPreset[] | undefined): AuditValue => ({
          t: 'presets',
          v: (list ?? []).map((p) => ({ name: p.name, columns: [...p.columns] })),
        })
        const presetKey = (list: CategoryPreset[] | undefined) =>
          JSON.stringify((list ?? []).map((p) => [p.name, p.columns]))
        if (presetKey(current.presets) !== presetKey(next.presets)) {
          changes.push({ field: 'presets', before: presetSummary(current.presets), after: presetSummary(next.presets) })
        }
        const stagesBefore = categoryStages(current)
        if (!sameRoute(stagesBefore, stages)) {
          changes.push({ field: 'stages', before: { t: 'stages', v: stagesBefore }, after: { t: 'stages', v: stages } })
        }
        if (changes.length === 0) return { ok: true, value: undefined }

        // a planilha fica no navegador: confere se cabe antes de aceitar
        // e ainda sobra folga para a auditoria e o resto do sistema continuarem gravando
        const nextCategories = categories.map((c) => (c.id === id ? next : c))
        const previous = localStorage.getItem(CATEGORIES_KEY)
        try {
          localStorage.setItem(CATEGORIES_KEY, JSON.stringify(nextCategories))
          localStorage.setItem(RESERVE_KEY, 'x'.repeat(RESERVE_CHARS))
          localStorage.removeItem(RESERVE_KEY)
        } catch {
          localStorage.removeItem(RESERVE_KEY)
          try {
            if (previous === null) localStorage.removeItem(CATEGORIES_KEY)
            else localStorage.setItem(CATEGORIES_KEY, previous)
          } catch {
            // voltar ao valor anterior ocupa menos espaço; se falhar, o estado em memória continua o anterior
          }
          return { ok: false, error: 'storageFull' }
        }
        setCategories(nextCategories)
        record({ where: 'categoriasClientes', action: 'categoryUpdate', target: before, changes })
        return { ok: true, value: undefined }
      },
    }
  }, [clientes, categories, setClientes, setCategories, record, t])

  return <ClientesContext.Provider value={value}>{children}</ClientesContext.Provider>
}
