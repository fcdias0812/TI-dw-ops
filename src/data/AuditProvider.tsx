import { useCallback, useMemo, type ReactNode } from 'react'
import { api } from './api'
import { AuditContext, type AuditApi, type AuditEntry, type AuditInput } from './audit-context'
import { store, useCollection, type RecordDto } from './server-store'

const NONE: AuditEntry[] = []

/**
 * Auditoria guardada no servidor. A tela manda só o que foi feito; a data e hora e quem fez
 * vêm do próprio servidor (pela sessão), e os registros nunca são alterados nem apagados.
 * Entrar e sair o servidor registra sozinho. Só quem pode ver a Auditoria recebe os registros.
 */
export function AuditProvider({ children }: { children: ReactNode }) {
  const [list] = useCollection<AuditEntry>('audit', NONE)
  // o servidor guarda na ordem em que aconteceu; a tela mostra o mais recente primeiro
  const entries = useMemo(() => [...list].reverse(), [list])

  const record = useCallback((input: AuditInput) => {
    const id = crypto.randomUUID()
    // depois das gravações que a ação fez (mesma fila)
    store.after(async () => {
      const rec = await api<RecordDto>('POST', '/api/audit', { id, ...input })
      store.insert(rec)
    })
  }, [])

  const value = useMemo<AuditApi>(() => ({ entries, record }), [entries, record])

  return <AuditContext.Provider value={value}>{children}</AuditContext.Provider>
}
