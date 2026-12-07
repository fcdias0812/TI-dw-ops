import { useMemo, type ReactNode } from 'react'
import { normalizeRoute, sameRoute } from '../config/processing'
import { DEFAULT_STOCK_TYPES, type ColumnMapping } from '../config/sheets'
import { colIndex } from '../lib/xlsx-map'
import { useI18n } from '../i18n/context'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue, type MappingItem } from './audit-context'
import {
  ClientesContext,
  categoryStages,
  type CategoryPreset,
  type CategoryTemplate,
  type ClientCategory,
  type Cliente,
  type ClientesValue,
  type StockSheet,
} from './clientes-context'
import { useDevices } from './devices-context'
import { SEED_CATEGORIES } from './seed-clientes'

const CATEGORIES_KEY = 'dwops.clientCategories'
const STOCK_KEY = 'dwops.stockSheet'
/** Teste de folga: depois de gravar, ainda precisa caber ~1 milhão de caracteres (auditoria e demais dados). */
const RESERVE_KEY = 'dwops.__reserve'
const RESERVE_CHARS = 1_000_000

const seedCategories = (): ClientCategory[] => SEED_CATEGORIES.map((id) => ({ id, name: null, builtin: id }))

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/** Colunas na ordem da planilha (A, B… AA), para a auditoria. */
const mappingItems = (mapping: ColumnMapping | undefined): MappingItem[] =>
  Object.entries(mapping ?? {})
    .sort(([a], [b]) => colIndex(a) - colIndex(b))
    .map(([column, s]) => ({ column, data: s.data, ...(s.lang ? { lang: s.lang } : {}) }))

/**
 * Grava já conferindo se cabe (a planilha fica no navegador) e se ainda sobra folga para a
 * auditoria e o resto do sistema continuarem gravando. false = não coube (nada mudou).
 */
function saveChecked(key: string, value: unknown) {
  const previous = localStorage.getItem(key)
  try {
    localStorage.setItem(key, JSON.stringify(value))
    localStorage.setItem(RESERVE_KEY, 'x'.repeat(RESERVE_CHARS))
    localStorage.removeItem(RESERVE_KEY)
    return true
  } catch {
    localStorage.removeItem(RESERVE_KEY)
    try {
      if (previous === null) localStorage.removeItem(key)
      else localStorage.setItem(key, previous)
    } catch {
      // voltar ao valor anterior ocupa menos espaço; se falhar, o estado em memória continua o anterior
    }
    return false
  }
}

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
  const [stockSheet, setStockSheet] = usePersistentState<StockSheet>(STOCK_KEY, { mapping: {}, deviceTypes: DEFAULT_STOCK_TYPES })
  const { types } = useDevices()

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
    const file = (tp: CategoryTemplate | undefined): AuditValue | undefined =>
      tp ? { t: 'file', name: tp.fileName, at: tp.importedAt } : undefined
    /** Modelo, aba e linha dos títulos: só o que mudou. */
    const templateChanges = (tb: CategoryTemplate | undefined, ta: CategoryTemplate | undefined): AuditChange[] => {
      const changes: AuditChange[] = []
      if (tb?.importedAt !== ta?.importedAt) changes.push({ field: 'template', before: file(tb), after: file(ta) })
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
      return changes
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
        changes.push(...templateChanges(current.template, next.template))
        const presetSummary = (list: CategoryPreset[] | undefined): AuditValue => ({
          t: 'presets',
          v: (list ?? []).map((p) => ({
            name: p.name,
            columns: [...p.columns],
            ...(p.stage ? { stage: p.stage } : {}),
            ...(p.mapping && Object.keys(p.mapping).length > 0 ? { mapping: mappingItems(p.mapping) } : {}),
          })),
        })
        const presetKey = (list: CategoryPreset[] | undefined) =>
          JSON.stringify((list ?? []).map((p) => [p.name, p.columns, p.stage ?? null, Object.entries(p.mapping ?? {}).sort()]))
        if (presetKey(current.presets) !== presetKey(next.presets)) {
          changes.push({ field: 'presets', before: presetSummary(current.presets), after: presetSummary(next.presets) })
        }
        const stagesBefore = categoryStages(current)
        if (!sameRoute(stagesBefore, stages)) {
          changes.push({ field: 'stages', before: { t: 'stages', v: stagesBefore }, after: { t: 'stages', v: stages } })
        }
        if (changes.length === 0) return { ok: true, value: undefined }

        // a planilha fica no navegador: confere se cabe antes de aceitar
        const nextCategories = categories.map((c) => (c.id === id ? next : c))
        if (!saveChecked(CATEGORIES_KEY, nextCategories)) return { ok: false, error: 'storageFull' }
        setCategories(nextCategories)
        record({ where: 'categoriasClientes', action: 'categoryUpdate', target: before, changes })
        return { ok: true, value: undefined }
      },

      stockSheet,

      updateStockSheet(input) {
        const next: StockSheet = { template: input.template, mapping: input.mapping, deviceTypes: [...input.deviceTypes] }
        const changes = templateChanges(stockSheet.template, next.template)
        const mb = mappingItems(stockSheet.mapping)
        const ma = mappingItems(next.mapping)
        if (JSON.stringify(mb) !== JSON.stringify(ma)) {
          changes.push({ field: 'mapping', before: { t: 'mapping', v: mb }, after: { t: 'mapping', v: ma } })
        }
        // as perguntas da observação também contam como mudança (não aparecem no resumo)
        const questionsKey = (m: ColumnMapping) => JSON.stringify(Object.entries(m).sort().map(([k, s]) => [k, s.questions ?? []]))
        const questionsChanged = questionsKey(stockSheet.mapping) !== questionsKey(next.mapping)
        if (questionsChanged && !changes.some((c) => c.field === 'mapping')) {
          changes.push({ field: 'mapping', before: { t: 'mapping', v: mb }, after: { t: 'mapping', v: ma } })
        }
        const typeNames = (ids: string[]): AuditValue => ({
          t: 'namesList',
          v: ids.map((typeId) => types.find((x) => x.id === typeId)?.name ?? { 'pt-BR': typeId }),
        })
        if ([...stockSheet.deviceTypes].sort().join() !== [...next.deviceTypes].sort().join()) {
          changes.push({ field: 'sheetDevices', before: typeNames(stockSheet.deviceTypes), after: typeNames(next.deviceTypes) })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        if (!saveChecked(STOCK_KEY, next)) return { ok: false, error: 'storageFull' }
        setStockSheet(next)
        record({ where: 'categoriasClientes', action: 'stockSheetUpdate', target: t.sheets.stockTitle, changes })
        return { ok: true, value: undefined }
      },
    }
  }, [clientes, categories, stockSheet, types, setClientes, setCategories, setStockSheet, record, t])

  return <ClientesContext.Provider value={value}>{children}</ClientesContext.Provider>
}
