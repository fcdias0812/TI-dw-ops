import { useState } from 'react'
import { useStoreStatus } from '../../data/server-store'
import { ConnectionNotice } from '../ui/ConnectionNotice'

/**
 * Avisos da conexão com o servidor no rodapé da área da tela: sem conexão (some sozinho quando
 * volta), versão de outra pessoa e alteração recusada (a pessoa fecha).
 */
export function ConnectionNotices() {
  const { offline, pending, conflicts, denied } = useStoreStatus()
  // quantos já foram vistos (fechados): aparece de novo só se acontecer outra vez
  const [seen, setSeen] = useState({ conflicts: 0, denied: 0 })
  const showConflict = conflicts > seen.conflicts
  const showDenied = denied > seen.denied
  if (!offline && !showConflict && !showDenied) return null
  return (
    <div className="sticky bottom-0 z-20 flex flex-col gap-2 px-4 pb-4 sm:px-8" aria-live="polite">
      {offline && <ConnectionNotice kind="offline" pending={pending} />}
      {showConflict && <ConnectionNotice kind="conflict" onDismiss={() => setSeen((s) => ({ ...s, conflicts }))} />}
      {showDenied && <ConnectionNotice kind="denied" onDismiss={() => setSeen((s) => ({ ...s, denied }))} />}
    </div>
  )
}
