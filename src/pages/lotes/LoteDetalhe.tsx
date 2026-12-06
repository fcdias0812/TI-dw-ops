import { ArrowLeft, Pencil, UserRoundPen } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { DetailList } from '../../components/ui/DetailList'
import { Dialog } from '../../components/ui/Dialog'
import { ItemHeader } from '../../components/ui/ItemHeader'
import { useClientes } from '../../data/clientes-context'
import { currentResponsible, dateOnly, useLotes } from '../../data/lotes-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { LoteFormDialog } from './LoteFormDialog'
import { ResponsibleDialog } from './ResponsibleDialog'
import { ResponsibleHistoryTable } from './ResponsibleHistoryTable'

interface LoteDetalheProps {
  loteId: string
  /** Cargo com permissão Editar; só Ver = página sem os botões de alterar. */
  editable: boolean
  /** Volta para a lista de lotes. */
  onBack: () => void
}

/** Página de um lote: dados dele e o histórico de responsáveis. */
export function LoteDetalhe({ loteId, editable, onBack }: LoteDetalheProps) {
  const { t, formatDate, formatDateTime } = useI18n()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const { users } = useUsers()
  const l = t.lotes
  const [dialog, setDialog] = useState<'edit' | 'responsible' | null>(null)
  const lote = lotes.find((x) => x.id === loteId)

  if (!lote) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Button variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />} onClick={onBack} className="-ml-2">
          {l.back}
        </Button>
        <Alert tone="warning">{l.notFound}</Alert>
      </div>
    )
  }

  // nomes de agora (o cliente ou a pessoa pode ter sido renomeado depois)
  const clienteName = clientes.find((c) => c.id === lote.clienteId)?.name
  const r = currentResponsible(lote)
  const responsibleName = r ? (users.find((u) => u.id === r.userId)?.name ?? r.userName) : undefined
  const close = () => setDialog(null)

  return (
    <div className="flex flex-col gap-6">
      <ItemHeader
        backLabel={l.back}
        onBack={onBack}
        focusTitle
        title={<span className="font-mono">{lote.code}</span>}
        subtitle={clienteName}
        actions={
          editable && (
            <>
              <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setDialog('edit')}>
                {l.edit}
              </Button>
              <Button icon={<UserRoundPen className="size-4" aria-hidden />} onClick={() => setDialog('responsible')}>
                {l.changeResponsible}
              </Button>
            </>
          )
        }
      />

      <Card>
        <CardHeader title={l.detailsTitle} />
        <div className="p-5">
          <DetailList
            items={[
              { label: l.code, value: <span className="font-mono">{lote.code}</span> },
              { label: l.client, value: clienteName },
              { label: l.arrivalDate, value: formatDate(dateOnly(lote.arrivalDate)) },
              { label: l.registeredAt, value: formatDateTime(new Date(lote.createdAt)) },
              {
                label: l.currentResponsible,
                value: responsibleName,
                hint: r && fill(l.since, { date: formatDateTime(new Date(r.from)) }),
              },
            ]}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title={l.historyTitle} description={l.historyCardDescription} />
        <div className="p-5">
          <ResponsibleHistoryTable lote={lote} />
        </div>
      </Card>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog === 'edit' && <LoteFormDialog lote={lote} onDone={close} />}
        {dialog === 'responsible' && <ResponsibleDialog lote={lote} onDone={close} />}
      </Dialog>
    </div>
  )
}
