import { useMemo, type ReactNode } from 'react'
import { navItem } from '../config/navigation'
import { ADMIN_CARGO } from '../config/permissions'
import { useI18n } from '../i18n/context'
import { usePersistentState } from '../lib/use-persistent-state'
import { CargosContext, type Cargo, type CargosValue } from './cargos-context'
import { SEED_CARGOS } from './seed-cargos'

const seed = (): Cargo[] =>
  SEED_CARGOS.map((c) => ({ id: c.id, name: null, builtin: c.id, permissions: c.permissions, createdAt: new Date().toISOString() }))

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/**
 * PROTÓTIPO: cargos guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda — as telas continuam iguais.
 */
export function CargosProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [cargos, setCargos] = usePersistentState<Cargo[]>('dwops.cargos', seed())

  const value = useMemo<CargosValue>(() => {
    const find = (id: string) => cargos.find((c) => c.id === id)
    const label = (c: Cargo) => c.name ?? (c.builtin ? t.roles[c.builtin] : c.id)
    const nameTaken = (name: string, exceptId?: string) =>
      cargos.some((c) => c.id !== exceptId && plain(label(c)) === plain(name))

    return {
      cargos,
      labelOf: (id) => {
        const c = find(id)
        return c ? label(c) : id
      },
      accessOf(cargoId, page) {
        const item = navItem(page)
        if (item?.permission === 'public') return 'view'
        if (!cargoId) return 'none'
        if (cargoId === ADMIN_CARGO) return item?.permission === 'view' ? 'view' : 'edit'
        return find(cargoId)?.permissions[page] ?? 'none'
      },
      create(input) {
        if (nameTaken(input.name)) return { ok: false, error: 'nameTaken' }
        const cargo: Cargo = {
          id: crypto.randomUUID(),
          name: input.name.trim(),
          permissions: input.permissions,
          createdAt: new Date().toISOString(),
        }
        setCargos((prev) => [...prev, cargo])
        return { ok: true, value: cargo }
      },
      update(id, input) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (nameTaken(input.name, id)) return { ok: false, error: 'nameTaken' }
        // cargo do sistema com o nome traduzido de sempre continua traduzido
        const name = current.builtin && input.name.trim() === label(current) ? current.name : input.name.trim()
        const permissions = id === ADMIN_CARGO ? current.permissions : input.permissions
        setCargos((prev) => prev.map((c) => (c.id === id ? { ...c, name, permissions } : c)))
        return { ok: true, value: undefined }
      },
    }
  }, [cargos, setCargos, t])

  return <CargosContext.Provider value={value}>{children}</CargosContext.Provider>
}
