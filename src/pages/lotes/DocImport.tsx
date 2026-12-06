import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { FileDrop } from '../../components/ui/FileDrop'
import { useAuth } from '../../auth/context'
import { useLotes, type DocImportSummary, type DocKind, type LoteError } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { DOC_ACCEPT, MAX_DOC_BYTES, readSanitizationDoc } from '../../lib/sanitization-docs'

type ImportResult = { summary: DocImportSummary } | { error: LoteError }

interface DocImportProps {
  loteId: string
  kind: DocKind
  label: string
  /** Texto da dica, com {size} para o tamanho máximo. */
  hint: string
  /** Todos para este equipamento (SSD sanitizado em outro equipamento). */
  equipamentoId?: string
}

/**
 * Área de importar documentos (vários de uma vez): lê cada arquivo, envia e
 * mostra o resumo do que aconteceu com cada um.
 */
export function DocImport({ loteId, kind, label, hint, equipamentoId }: DocImportProps) {
  const { t, formatNumber } = useI18n()
  const { user } = useAuth()
  const { importDocuments } = useLotes()
  const d = t.docs
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)

  async function send(files: File[]) {
    if (!user) return
    setBusy(true)
    setResult(null)
    try {
      const inputs = await Promise.all(files.map(async (file) => ({ file, read: await readSanitizationDoc(file).catch(() => null) })))
      const r = await importDocuments(loteId, kind, inputs, { id: user.id, name: user.name }, equipamentoId)
      setResult(r.ok ? { summary: r.value } : { error: r.error })
    } catch {
      setResult({ error: 'storageFull' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <FileDrop
        label={label}
        hint={fill(hint, { size: `${formatNumber(MAX_DOC_BYTES / (1024 * 1024))} MB` })}
        accept={DOC_ACCEPT}
        onFiles={(files) => void send(files)}
        busy={busy ? d.reading : undefined}
      />
      {result && <Summary result={result} kind={kind} />}
    </div>
  )
}

/** Resumo do envio: um aviso para cada situação que aconteceu. */
function Summary({ result, kind }: { result: ImportResult; kind: DocKind }) {
  const { t, formatNumber } = useI18n()
  const d = t.docs
  if ('error' in result) {
    const text = result.error === 'storageFull' ? d.storageFull : result.error === 'locked' ? d.lockedError : d.importError
    return <Alert tone="danger">{text}</Alert>
  }
  const s = result.summary
  const names = (list: string[]) => list.join(', ')
  const empty = Object.values(s).every((list) => list.length === 0)
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {empty && <Alert tone="info">{d.resultNothing}</Alert>}
      {s.attached.length > 0 && <Alert tone="success">{fill(d.resultAttached, { count: formatNumber(s.attached.length) })}</Alert>}
      {s.pending.length > 0 && <Alert tone="warning">{fill(d.resultPending, { count: formatNumber(s.pending.length) })}</Alert>}
      {s.rejected.length > 0 && (
        <Alert tone="warning">
          {fill(kind === 'validation' ? d.resultRejectedValidation : d.resultRejectedDevice, { names: names(s.rejected) })}
        </Alert>
      )}
      {s.duplicates.length > 0 && <Alert tone="info">{fill(d.resultDuplicates, { names: names(s.duplicates) })}</Alert>}
      {s.unread.length > 0 && <Alert tone="danger">{fill(d.resultUnread, { names: names(s.unread) })}</Alert>}
    </div>
  )
}
