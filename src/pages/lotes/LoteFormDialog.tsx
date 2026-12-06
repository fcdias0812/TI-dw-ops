import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { StagePicker } from '../../components/ui/StagePicker'
import type { ProcessingStage } from '../../config/processing'
import { categoryStages, useClientes } from '../../data/clientes-context'
import {
  MIN_ARRIVAL_DATE,
  lockedStages,
  loteRoute,
  useLotes,
  type Lote,
  type LoteError,
  type LoteSpreadsheet,
} from '../../data/lotes-context'
import { useUsers } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { isValidISODate, todayISO } from '../../lib/dates'
import { LoteSpreadsheetSection } from './LoteSpreadsheetSection'
import { stagePickerItems } from './stage-items'

interface LoteFormDialogProps {
  /** Sem lote = cadastro (com o responsável); com lote = edição (código, cliente e data). */
  lote?: Lote
  onDone: () => void
}

/** Rótulo de uma seleção, com asterisco de obrigatório (mesmo jeito do Field). */
function SelectLabel({ children }: { children: string }) {
  return (
    <span className="text-sm font-medium text-ink">
      {children}
      <span className="ml-0.5 text-danger">*</span>
    </span>
  )
}

/** Conteúdo da janela de cadastrar/editar lote (usar dentro de <Dialog>). */
export function LoteFormDialog({ lote, onDone }: LoteFormDialogProps) {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { clientes, categories } = useClientes()
  const { users } = useUsers()
  const { create, update } = useLotes()
  const l = t.lotes
  const today = todayISO()

  // lote novo: só clientes ativos; na edição, o cliente atual continua valendo mesmo se ficou inativo
  const clientOptions = clientes
    .filter((c) => c.active || c.id === lote?.clienteId)
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map((c) => ({ value: c.id, label: c.name }))
  const userOptions = users
    .filter((u) => u.active)
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map((u) => ({ value: u.id, label: u.name }))

  const [code, setCode] = useState(lote?.code ?? '')
  const [clienteId, setClienteId] = useState(lote?.clienteId ?? clientOptions[0]?.value ?? '')
  const [arrivalDate, setArrivalDate] = useState(lote?.arrivalDate ?? today)
  // quem está cadastrando já vem como responsável
  const [responsibleId, setResponsibleId] = useState(
    userOptions.some((o) => o.value === user?.id) ? (user?.id ?? '') : (userOptions[0]?.value ?? ''),
  )
  const [spreadsheet, setSpreadsheet] = useState<LoteSpreadsheet | undefined>(lote?.spreadsheet)
  // etapas padrão da categoria do cliente; no lote que já andou, as que ficaram para trás não mudam
  const defaultStages = (id: string) => categoryStages(categories.find((c) => c.id === clientes.find((x) => x.id === id)?.categoryId))
  const [locked] = useState(() => (lote ? lockedStages(lote) : undefined))
  const [route, setRoute] = useState<ProcessingStage[]>(() => (lote ? loteRoute(lote) : defaultStages(clienteId)))
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<LoteError | null>(null)

  const dateOk = isValidISODate(arrivalDate) && arrivalDate >= MIN_ARRIVAL_DATE && arrivalDate <= today
  const blocked = clientOptions.length === 0 || (!lote && userOptions.length === 0)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    const sheetOk = !spreadsheet || (spreadsheet.rows.length > 0 && spreadsheet.receiveTypes.length > 0)
    if (blocked || !code.trim() || !dateOk || !sheetOk) return
    const input = { code, clienteId, arrivalDate, spreadsheet, route }
    const result = lote ? update(lote.id, input) : create({ ...input, responsibleId })
    if (!result.ok) {
      setError(result.error)
      return
    }
    onDone()
  }

  const codeError = error === 'codeTaken' ? l.codeTaken : submitted && !code.trim() ? l.required : undefined
  const dateError = error === 'invalidDate' || (submitted && !dateOk) ? l.dateInvalid : undefined

  return (
    <DialogContent
      title={lote ? l.editTitle : l.createTitle}
      description={lote ? l.editDescription : l.createDescription}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {clientOptions.length === 0 && <Alert tone="warning">{l.noClients}</Alert>}
        {!lote && userOptions.length === 0 && <Alert tone="warning">{l.noUsers}</Alert>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={l.code}
            placeholder={l.codePlaceholder}
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              if (error === 'codeTaken') setError(null)
            }}
            error={codeError}
            required
            autoFocus
          />
          <Field
            label={l.arrivalDate}
            type="date"
            min={MIN_ARRIVAL_DATE}
            max={today}
            value={arrivalDate}
            onChange={(e) => {
              setArrivalDate(e.target.value)
              if (error === 'invalidDate') setError(null)
            }}
            error={dateError}
            required
          />
        </div>

        {clientOptions.length > 0 && (
          <div className="flex flex-col items-start gap-1.5">
            <SelectLabel>{l.client}</SelectLabel>
            <Select
              label={l.client}
              value={clienteId}
              onChange={(v) => {
                setClienteId(v)
                // outro cliente: volta para as etapas padrão da categoria dele
                const next = defaultStages(v)
                setRoute(
                  stagePickerItems(t, locked)
                    .filter((i) => (i.locked ? route.includes(i.value) : next.includes(i.value)))
                    .map((i) => i.value),
                )
                if (error === 'invalidClient') setError(null)
              }}
              options={clientOptions}
              className="w-full"
            />
            {error === 'invalidClient' && <p className="text-xs text-danger-ink">{l.invalidClient}</p>}
          </div>
        )}

        {!lote && userOptions.length > 0 && (
          <div className="flex flex-col items-start gap-1.5">
            <SelectLabel>{l.responsible}</SelectLabel>
            <Select
              label={l.responsible}
              value={responsibleId}
              onChange={(v) => {
                setResponsibleId(v)
                if (error === 'invalidUser') setError(null)
              }}
              options={userOptions}
              className="w-full"
            />
            {error === 'invalidUser' && <p className="text-xs text-danger-ink">{l.invalidUser}</p>}
          </div>
        )}

        <StagePicker<ProcessingStage>
          label={l.stagesLabel}
          hint={l.stagesHint}
          items={stagePickerItems(t, locked)}
          value={route}
          onChange={(v) => {
            setRoute(v)
            if (error === 'invalidRoute') setError(null)
          }}
        />
        {error === 'invalidRoute' && <Alert tone="danger">{l.invalidRoute}</Alert>}

        <LoteSpreadsheetSection
          value={spreadsheet}
          onChange={(v) => {
            setSpreadsheet(v)
            if (error === 'noReceiveTypes' || error === 'storageFull') setError(null)
          }}
          submitted={submitted}
        />
        {error === 'storageFull' && <Alert tone="danger">{l.storageFull}</Alert>}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit" disabled={blocked}>
            {lote ? l.save : l.create}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
