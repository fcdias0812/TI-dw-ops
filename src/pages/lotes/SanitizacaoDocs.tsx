import { Link2 } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { LockedSection } from '../../components/ui/LockedSection'
import { Select } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { DOCS_PER_DEVICE } from '../../config/processing'
import { hasSsd, sanitizationStatus, useLotes, type Equipamento, type Lote, type LoteDocument } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { normSerial } from '../../lib/sanitization-docs'
import { DocActions } from './DocActions'
import { DocImport } from './DocImport'
import { docMeta } from './docs-format'

interface SanitizacaoDocsProps {
  lote: Lote
  /** Pode enviar, anexar e excluir (cargo com Editar). */
  editable: boolean
}

/** Rótulo do equipamento nas escolhas: serial · marca modelo. */
const deviceLabel = (e: Equipamento) =>
  [e.info.serial ?? '—', [e.info.marca, e.info.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ')

/**
 * Etapa Sanitização + Validação: no lugar da conferência, os documentos de
 * sanitização (2 por equipamento, anexados pelo serial) e, depois de todos, a
 * validação (5% dos equipamentos). Os dois completos liberam avançar a etapa.
 */
export function SanitizacaoDocs({ lote, editable }: SanitizacaoDocsProps) {
  const i18n = useI18n()
  const { t, formatNumber } = i18n
  const d = t.docs
  const status = sanitizationStatus(lote)
  const docs = lote.documents ?? []
  const devices = lote.equipamentos ?? []
  const pending = docs.filter((x) => x.kind === 'sanitization' && !x.equipamentoId)
  const validations = docs.filter((x) => x.kind === 'validation' && x.equipamentoId)
  const [assigning, setAssigning] = useState<LoteDocument | null>(null)
  const serialOf = (id?: string) => devices.find((e) => e.id === id)?.info.serial ?? '—'

  const fileColumn: Column<LoteDocument> = {
    key: 'file',
    header: d.colFile,
    kind: 'text',
    render: (x) => (
      <span className="block min-w-48">
        <span className="block font-medium break-all">{x.fileName}</span>
        <span className="block text-xs text-subtle">{docMeta(x, i18n)}</span>
      </span>
    ),
    sortValue: (x) => x.fileName,
  }

  const pendingColumns: Column<LoteDocument>[] = [
    fileColumn,
    { key: 'serial', header: d.colSerial, kind: 'code', render: (x) => x.serial ?? '—', sortValue: (x) => x.serial ?? '' },
    {
      key: 'reason',
      header: d.colReason,
      kind: 'status',
      render: (x) => <StatusBadge tone="warning" label={d.reasons[x.pending ?? 'noSerial']} />,
    },
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => (
        <DocActions
          loteId={lote.id}
          doc={x}
          removable={editable}
          extra={editable ? { label: d.assign, icon: <Link2 aria-hidden />, onSelect: () => setAssigning(x) } : undefined}
        />
      ),
    },
  ]

  const validationColumns: Column<LoteDocument>[] = [
    {
      key: 'device',
      header: d.colDevice,
      kind: 'code',
      render: (x) => <span className="whitespace-nowrap">{serialOf(x.equipamentoId)}</span>,
    },
    fileColumn,
    {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => <DocActions loteId={lote.id} doc={x} removable={editable} />,
    },
  ]

  return (
    <>
      <Card>
        <CardHeader title={d.title} description={d.description} />
        <div className="flex flex-col gap-4 p-5">
          <div>
            <StatusBadge
              tone={status.docsDone ? 'success' : 'info'}
              label={fill(d.progress, { done: formatNumber(status.complete), total: formatNumber(status.total) })}
            />
          </div>
          {editable && <DocImport loteId={lote.id} kind="sanitization" label={d.importLabel} hint={d.importHint} />}
          {pending.length > 0 && (
            <section className="flex flex-col gap-3" aria-labelledby="docs-pending">
              <div>
                <h3 id="docs-pending" className="text-sm font-semibold text-ink">
                  {d.pendingTitle}
                </h3>
                <p className="text-sm text-subtle">{d.pendingDescription}</p>
              </div>
              <Table columns={pendingColumns} rows={pending} rowKey={(x) => x.id} />
            </section>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={d.validationTitle} description={d.validationDescription} />
        <div className="flex flex-col gap-4 p-5">
          {!status.docsDone ? (
            <LockedSection title={d.validationLabel} message={d.validationLocked} />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={status.ready ? 'success' : 'info'}
                  label={fill(d.validationProgress, { done: formatNumber(status.validated), count: formatNumber(status.validationNeeded) })}
                />
                <p className="text-sm text-muted">
                  {fill(d.validationNeeded, { count: formatNumber(status.validationNeeded), total: formatNumber(status.total) })}
                </p>
              </div>
              {editable && status.validationNeeded > 0 && (
                <DocImport loteId={lote.id} kind="validation" label={d.validationLabel} hint={d.validationHint} />
              )}
              {(status.validationNeeded > 0 || validations.length > 0) && (
                <Table columns={validationColumns} rows={validations} rowKey={(x) => x.id} empty={d.validationEmpty} />
              )}
              {status.ready && <Alert tone="success">{d.ready}</Alert>}
            </>
          )}
        </div>
      </Card>

      <Dialog open={assigning !== null} onOpenChange={(open) => !open && setAssigning(null)}>
        {assigning && <AssignDialog lote={lote} doc={assigning} onDone={() => setAssigning(null)} />}
      </Dialog>
    </>
  )
}

/** Escolher o equipamento de um documento "para conferir". */
function AssignDialog({ lote, doc, onDone }: { lote: Lote; doc: LoteDocument; onDone: () => void }) {
  const { t } = useI18n()
  const { assignDocument } = useLotes()
  const d = t.docs
  const count = sanitizationStatus(lote).count
  // só equipamentos que ainda não têm os 2 documentos
  const options = (lote.equipamentos ?? []).filter((e) => hasSsd(e) && (count.get(e.id) ?? 0) < DOCS_PER_DEVICE)
  const [chosen, setChosen] = useState(options[0]?.id ?? '')
  const [error, setError] = useState(false)
  const device = options.find((e) => e.id === chosen)
  const otherHost = !!device && !!doc.serial && normSerial(doc.serial) !== normSerial(device.info.serial)

  function confirm() {
    if (!device) return
    if (assignDocument(lote.id, doc.id, device.id).ok) onDone()
    else setError(true)
  }

  return (
    <DialogContent
      size="confirm"
      title={d.assignTitle}
      description={fill(d.assignDescription, { name: doc.fileName })}
      closeLabel={t.versions.close}
    >
      <div className="flex flex-col gap-4">
        {options.length === 0 ? (
          <Alert tone="info">{d.assignNone}</Alert>
        ) : (
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-sm font-medium text-ink" aria-hidden>
              {d.assignDevice}
            </span>
            <Select
              label={d.assignDevice}
              value={chosen}
              onChange={(v) => {
                setChosen(v)
                setError(false)
              }}
              options={options.map((e) => ({ value: e.id, label: deviceLabel(e) }))}
              className="h-10 w-full"
            />
          </div>
        )}
        {otherHost && <Alert tone="warning">{fill(d.assignOtherHost, { serial: doc.serial ?? '' })}</Alert>}
        {error && <Alert tone="danger">{d.assignError}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button icon={<Link2 className="size-4" aria-hidden />} disabled={!device} onClick={confirm}>
          {d.assignButton}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
