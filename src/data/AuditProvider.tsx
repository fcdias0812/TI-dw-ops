import { useCallback, useMemo, useRef, type ReactNode } from 'react'
import { usePersistentState } from '../lib/use-persistent-state'
import { AuditContext, type Actor, type AuditApi, type AuditEntry, type AuditInput } from './audit-context'

/** PROTÓTIPO: o navegador guarda só os registros mais recentes. Com servidor, guarda tudo. */
const MAX_ENTRIES = 5000

/**
 * PROTÓTIPO: auditoria guardada no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda — as telas continuam iguais.
 */
export function AuditProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = usePersistentState<AuditEntry[]>('dwops.audit', [])
  const actorRef = useRef<Actor | null>(null)

  const record = useCallback(
    (input: AuditInput, actor?: Actor) => {
      const who = actor ?? actorRef.current
      if (!who) return
      const entry: AuditEntry = {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        actorId: who.id,
        actorName: who.name,
        actorLogin: who.login,
        ...input,
      }
      setEntries((prev) => [entry, ...prev].slice(0, MAX_ENTRIES))
    },
    [setEntries],
  )

  const setActor = useCallback((actor: Actor | null) => {
    actorRef.current = actor
  }, [])

  const value = useMemo<AuditApi>(() => ({ entries, record, setActor }), [entries, record, setActor])

  return <AuditContext.Provider value={value}>{children}</AuditContext.Provider>
}
