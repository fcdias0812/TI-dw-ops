import { useMemo, type ReactNode } from 'react'
import { navItem, PERMISSION_MODULES } from '../config/navigation'
import { ADMIN_CARGO, CARGO_ACTIONS } from '../config/permissions'
import { useI18n } from '../i18n/context'
import { useCollection } from './server-store'
import { useAudit, type AuditChange } from './audit-context'
import { CargosContext, type Cargo, type CargoInput, type CargosValue } from './cargos-context'
import { SEED_CARGOS } from './seed-cargos'

const seed = (): Cargo[] =>
  SEED_CARGOS.map((c) => ({ id: c.id, name: null, builtin: c.id, permissions: c.permissions, createdAt: new Date().toISOString() }))

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/**
 * Cargos guardados no servidor (os que vêm com o sistema vão para lá no primeiro uso).
 * O servidor confere de novo as regras: ninguém muda as permissões do próprio cargo nem as do
 * Administrador.
 */
export function CargosProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [cargos, setCargos] = useCollection<Cargo>('cargos', seed)
  const { record } = useAudit()

  const value = useMemo<CargosValue>(() => {
    const find = (id: string) => cargos.find((c) => c.id === id)
    const label = (c: Cargo) => c.name ?? (c.builtin ? t.roles[c.builtin] : c.id)
    const nameTaken = (name: string, exceptId?: string) =>
      cargos.some((c) => c.id !== exceptId && plain(label(c)) === plain(name))

    // auditoria: só as permissões que mudaram
    const permissionChanges = (before: CargoInput['permissions'] | null, after: CargoInput['permissions']) =>
      PERMISSION_MODULES.flatMap((m): AuditChange[] => {
        const from = before ? (before[m.id] ?? 'none') : undefined
        const to = after[m.id] ?? 'none'
        if (from === to || (from === undefined && to === 'none')) return []
        return [
          {
            field: `perm:${m.id}`,
            before: from === undefined ? undefined : { t: 'access', v: from },
            after: { t: 'access', v: to },
          },
        ]
      })
    const actionChanges = (before: CargoInput['actions'] | null, after: CargoInput['actions']) =>
      CARGO_ACTIONS.flatMap((a): AuditChange[] => {
        const from = before ? !!before[a] : undefined
        const to = !!after[a]
        if (from === to || (from === undefined && !to)) return []
        return [{ field: `act:${a}`, before: from === undefined ? undefined : { t: 'allowed', v: from }, after: { t: 'allowed', v: to } }]
      })
    const onlyOn = (actions: CargoInput['actions']) => Object.fromEntries(CARGO_ACTIONS.filter((a) => actions[a]).map((a) => [a, true]))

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
      can(cargoId, action) {
        if (!cargoId) return false
        if (cargoId === ADMIN_CARGO) return true
        return !!find(cargoId)?.actions?.[action]
      },
      create(input) {
        if (nameTaken(input.name)) return { ok: false, error: 'nameTaken' }
        const cargo: Cargo = {
          id: crypto.randomUUID(),
          name: input.name.trim(),
          permissions: input.permissions,
          actions: onlyOn(input.actions),
          createdAt: new Date().toISOString(),
        }
        setCargos((prev) => [...prev, cargo])
        record({
          where: 'cargos',
          action: 'cargoCreate',
          target: cargo.name ?? '',
          changes: [{ field: 'name', after: { t: 'text', v: cargo.name ?? '' } }, ...permissionChanges(null, cargo.permissions), ...actionChanges(null, cargo.actions ?? {})],
        })
        return { ok: true, value: cargo }
      },
      update(id, input) {
        const current = find(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (nameTaken(input.name, id)) return { ok: false, error: 'nameTaken' }
        // cargo do sistema com o nome traduzido de sempre continua traduzido
        const name = current.builtin && input.name.trim() === label(current) ? current.name : input.name.trim()
        const permissions = id === ADMIN_CARGO ? current.permissions : input.permissions
        const actions = id === ADMIN_CARGO ? current.actions : onlyOn(input.actions)
        setCargos((prev) => prev.map((c) => (c.id === id ? { ...c, name, permissions, actions } : c)))
        const changes: AuditChange[] = []
        const before = label(current)
        const after = label({ ...current, name })
        if (before !== after) changes.push({ field: 'name', before: { t: 'text', v: before }, after: { t: 'text', v: after } })
        changes.push(...permissionChanges(current.permissions, permissions))
        changes.push(...actionChanges(current.actions ?? {}, actions ?? {}))
        if (changes.length > 0) record({ where: 'cargos', action: 'cargoUpdate', target: before, changes })
        return { ok: true, value: undefined }
      },
    }
  }, [cargos, setCargos, t, record])

  return <CargosContext.Provider value={value}>{children}</CargosContext.Provider>
}
