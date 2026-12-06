import { FileText } from 'lucide-react'
import { Alert } from '../../components/ui/Alert'
import { DialogContent } from '../../components/ui/Dialog'
import { FileCard } from '../../components/ui/FileDrop'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Equipamento, Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { DocActions } from './DocActions'
import { DocImport } from './DocImport'
import { docMeta } from './docs-format'

interface DeviceDocsDialogProps {
  lote: Lote
  equipamento: Equipamento
  /** Pode enviar e excluir: cargo com Editar e lote na etapa de sanitização. */
  canChange: boolean
  /** Por que não dá para mudar (ex.: lote fora da etapa), para quem pode editar. */
  lockedNote?: string
  /** Aberta pelo "SSD sanitizado em outro equipamento": mostra a área de envio. */
  other: boolean
}

/**
 * Documentos de um equipamento: os anexados (sanitização e validação) e, para
 * o equipamento que não liga, o envio dos documentos do SSD sanitizado em
 * outro equipamento (ficam neste equipamento mesmo com o serial do outro).
 */
export function DeviceDocsDialog({ lote, equipamento, canChange, lockedNote, other }: DeviceDocsDialogProps) {
  const i18n = useI18n()
  const { t } = i18n
  const d = t.docs
  const docs = (lote.documents ?? []).filter((x) => x.equipamentoId === equipamento.id)

  return (
    <DialogContent
      title={fill(d.deviceDocsTitle, { serial: equipamento.info.serial ?? '—' })}
      description={d.deviceDocsDescription}
      closeLabel={t.versions.close}
    >
      <div className="flex flex-col gap-5">
        {docs.length === 0 ? (
          <p className="text-sm text-subtle">{d.none}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {docs.map((x) => (
              <li key={x.id}>
                <FileCard
                  icon={<FileText className="size-5" aria-hidden />}
                  name={x.fileName}
                  meta={docMeta(x, i18n)}
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      {x.kind === 'validation' && <StatusBadge tone="success" label={d.kinds.validation} />}
                      {x.passed === false && <StatusBadge tone="danger" label={d.failed} />}
                      {x.otherHost && <StatusBadge tone="warning" label={fill(d.otherHost, { serial: x.serial ?? '—' })} />}
                      <DocActions loteId={lote.id} doc={x} removable={canChange} />
                    </div>
                  }
                />
              </li>
            ))}
          </ul>
        )}

        {other && (
          <section className="flex flex-col gap-3" aria-labelledby="docs-other">
            <div>
              <h3 id="docs-other" className="text-sm font-semibold text-ink">
                {d.otherTitle}
              </h3>
              <p className="text-sm text-subtle">{d.otherDescription}</p>
            </div>
            {canChange ? (
              <DocImport loteId={lote.id} kind="sanitization" label={d.otherLabel} hint={d.importHint} equipamentoId={equipamento.id} />
            ) : (
              lockedNote && <Alert tone="info">{lockedNote}</Alert>
            )}
          </section>
        )}
      </div>
    </DialogContent>
  )
}
