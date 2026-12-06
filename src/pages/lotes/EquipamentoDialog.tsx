import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Stopwatch } from '../../components/ui/Stopwatch'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { YesNoSwitch } from '../../components/ui/YesNoSwitch'
import { REQUIRED_FIELDS, formatDeviceField, type DeviceField } from '../../config/devices'
import { CHECK_IN_STAGES, TIMED_STAGES } from '../../config/processing'
import { findSheetRow, flagOf } from '../../data/device-lookup'
import { nameIn, useDevices, visibleQuestions, type Answers } from '../../data/devices-context'
import {
  currentStage,
  runningTimer,
  stageTimeMs,
  useLotes,
  type Equipamento,
  type Lote,
  type LoteError,
  type LoteSheetRow,
} from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { DeviceStageTimes } from './DeviceStageTimes'

export interface ScanResult {
  /** Id da categoria escolhida ao bipar. */
  category: string
  /** O que foi digitado/bipado. */
  value: string
  /** Linha da lista do cliente achada pelo serial (ou IMEI). */
  row?: LoteSheetRow
}

type EquipamentoDialogProps = {
  lote: Lote
  onSaved: (serial: string) => void
  /** Fecha a janela sem salvar (no equipamento novo, depois de confirmar o descarte). */
  onClose: () => void
} & (
  | { /** Equipamento novo, vindo do campo de bipar. */ scan: ScanResult; equipamento?: undefined }
  | { /** Equipamento já conferido, aberto pela lista para corrigir. */ equipamento: Equipamento; scan?: undefined }
)

type Info = Partial<Record<DeviceField, string>>

/** Informações iniciais: da lista do cliente, quando achou; senão só o que foi bipado. */
function initialInfo(scan: ScanResult, fields: DeviceField[]): Info {
  const { row } = scan
  const raw: Info = row
    ? {
        serial: row.serial ?? '',
        imei: row.imei ?? '',
        patrimonio: row.patrimonio ?? '',
        marca: row.marca ?? '',
        modelo: row.modelo ?? '',
        // categoria que pergunta "O que é?": o tipo escrito na planilha já diz
        oQueE: fields.includes('oQueE') ? row.type : '',
      }
    : { serial: scan.value }
  // já no jeito certo de escrever (serial em maiúsculas etc.)
  const info: Info = {}
  for (const [field, value] of Object.entries(raw) as [DeviceField, string][]) info[field] = formatDeviceField(field, value)
  return info
}

/**
 * Janela do equipamento: no bipar, vem preenchida pela lista do cliente para
 * conferir e salvar; aberta pela lista, mostra o que foi gravado para corrigir.
 * Equipamento novo: o tempo da conferência conta de quando a janela abre até
 * salvar. Por isso a janela é protegida: clicar fora não fecha, e Cancelar, X
 * e Esc pedem para confirmar o descarte.
 */
export function EquipamentoDialog({ lote, scan, equipamento, onSaved, onClose }: EquipamentoDialogProps) {
  const { t, lang, formatDateTime } = useI18n()
  const { user } = useAuth()
  const { addEquipamento, updateEquipamento } = useLotes()
  const { types, questions } = useDevices()
  const l = t.lotes
  const d = t.devices

  const [startedAt] = useState(() => new Date().toISOString())
  const [category, setCategory] = useState(equipamento?.category ?? scan!.category)
  const [info, setInfo] = useState<Info>(() =>
    equipamento ? { ...equipamento.info } : initialInfo(scan!, types.find((x) => x.id === scan!.category)?.fields ?? []),
  )
  // componentes começam em Sim (o comum é ter SSD e RAM); equipamento antigo sem a resposta também
  const [checks, setChecks] = useState<Answers>(() => ({
    ...Object.fromEntries(questions.filter((q) => q.component).map((q) => [q.id, true])),
    ...(equipamento?.checks ?? {}),
  }))
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<LoteError | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const spec = types.find((x) => x.id === category)
  const fields = spec?.fields ?? []
  const withImei = fields.includes('imei')
  // situação com o serial/IMEI de agora (muda se ele for corrigido aqui)
  const row =
    findSheetRow(lote.spreadsheet, info.serial ?? '', withImei) ??
    (info.imei ? findSheetRow(lote.spreadsheet, info.imei, withImei) : undefined)
  const flag = flagOf(lote.spreadsheet, row)
  const missing = (field: DeviceField) => REQUIRED_FIELDS.includes(field) && !info[field]?.trim()
  // categoria inativa continua aparecendo no equipamento que já era dela
  const categoryOptions = types.filter((x) => x.active || x.id === category).map((x) => ({ value: x.id, label: nameIn(x.name, lang) }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!user || !spec || fields.some(missing)) return
    const result = equipamento
      ? updateEquipamento(lote.id, equipamento.id, { category, info, checks })
      : addEquipamento(lote.id, { category, info, checks, startedAt }, { id: user.id, name: user.name })
    if (!result.ok) {
      setError(result.error)
      return
    }
    onSaved(result.value.info.serial ?? '')
  }

  const notice = !lote.spreadsheet ? (
    <Alert tone="info">{l.deviceNoSheet}</Alert>
  ) : flag === 'esperado' ? (
    <Alert tone="success">{fill(l.deviceFound, { type: row?.type || l.emptyType })}</Alert>
  ) : flag === 'foraRecebimento' ? (
    <Alert tone="warning">{fill(l.deviceOutOfReceipt, { type: row?.type || l.emptyType })}</Alert>
  ) : (
    <Alert tone="warning">{equipamento ? l.deviceNotInList : l.deviceNotFound}</Alert>
  )

  // verificações e, separados embaixo, os componentes
  const visible = visibleQuestions(types, questions, category, checks)
  const checkList = visible.filter((q) => !q.component)
  const componentList = visible.filter((q) => q.component)
  const switches = (list: typeof visible) => (
    <div className="flex flex-col divide-y divide-border">
      {list.map((q) => (
        <YesNoSwitch
          key={q.id}
          label={nameIn(q.text, lang)}
          checked={checks[q.id] === true}
          onChange={(on) => setChecks((prev) => ({ ...prev, [q.id]: on }))}
        />
      ))}
    </div>
  )
  // equipamento novo: o tempo está contando, então fechar pede confirmação
  const guarded = !equipamento

  // no topo, o tempo da etapa atual: a conferência só na conferência; nas etapas
  // cronometradas, o tempo do equipamento nela (somando todas as vezes)
  const stage = currentStage(lote)
  const live = equipamento && (lote.equipamentos?.find((e) => e.id === equipamento.id) ?? equipamento)
  let headerTimer = null
  if (!equipamento) {
    headerTimer = <Stopwatch since={startedAt} label={l.checkInTimer} />
  } else if (live && !lote.finishedAt && TIMED_STAGES.includes(stage) && live.timers?.some((x) => x.stage === stage)) {
    const label = fill(t.timer.stageTimeLabel, { stage: l.stages[stage] })
    const running = runningTimer(live, stage)
    const closed = stageTimeMs({ ...live, timers: live.timers.filter((x) => x.to) }, stage, 0)
    // o cronômetro mostra início → agora; o que já foi feito antes entra recuando o início
    headerTimer = running ? (
      <Stopwatch since={new Date(new Date(running.from).getTime() - closed).toISOString()} label={label} />
    ) : (
      <Stopwatch since={new Date(0).toISOString()} until={new Date(closed).toISOString()} label={label} />
    )
  } else if (!lote.finishedAt && CHECK_IN_STAGES.includes(stage) && equipamento.startedAt) {
    // já salvo: o tempo que a conferência levou (registros antigos não têm)
    headerTimer = <Stopwatch since={equipamento.startedAt} until={equipamento.createdAt} label={l.checkInTimeTaken} />
  }

  return (
    <DialogContent
      title={equipamento ? l.deviceEditTitle : l.deviceTitle}
      description={
        equipamento
          ? fill(l.deviceEditDescription, { name: equipamento.userName, date: formatDateTime(new Date(equipamento.createdAt)) })
          : l.deviceDescription
      }
      closeLabel={t.versions.close}
      onCloseRequest={guarded ? () => setConfirmDiscard(true) : undefined}
      headerExtra={headerTimer}
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        {notice}

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {d.category}
            <span className="ml-0.5 text-danger">*</span>
          </span>
          <Select
            label={d.category}
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            className="h-10 w-full sm:max-w-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <Field
              key={field}
              label={d.fields[field]}
              value={info[field] ?? ''}
              onChange={(e) => {
                const v = e.target.value
                setInfo((prev) => ({ ...prev, [field]: v }))
                if (error === 'duplicateDevice') setError(null)
              }}
              // ao sair do campo, o sistema corrige o jeito de escrever
              onBlur={() => setInfo((prev) => ({ ...prev, [field]: formatDeviceField(field, prev[field] ?? '') }))}
              required={REQUIRED_FIELDS.includes(field)}
              error={submitted && missing(field) ? l.required : undefined}
              className={field === 'oQueE' ? 'sm:col-span-2' : undefined}
              autoComplete="off"
              spellCheck={false}
            />
          ))}
        </div>

        {checkList.length > 0 && (
          <fieldset className="flex flex-col border-t border-border pt-3">
            <legend className="sr-only">{l.checksTitle}</legend>
            <p className="mb-1 text-sm font-semibold text-ink" aria-hidden>
              {l.checksTitle}
            </p>
            {switches(checkList)}
          </fieldset>
        )}

        {componentList.length > 0 && (
          <fieldset className="flex flex-col border-t border-border pt-3">
            <legend className="sr-only">{l.componentsTitle}</legend>
            <p className="mb-1 text-sm font-semibold text-ink" aria-hidden>
              {l.componentsTitle}
            </p>
            {switches(componentList)}
          </fieldset>
        )}

        {equipamento && <DeviceStageTimes lote={lote} equipamento={equipamento} />}

        {error === 'duplicateDevice' && <Alert tone="danger">{l.duplicateOnSave}</Alert>}
        {error === 'storageFull' && <Alert tone="danger">{l.storageFull}</Alert>}
        {error === 'notFound' && <Alert tone="danger">{l.notFound}</Alert>}
        {error === 'invalidDevice' && <Alert tone="danger">{l.invalidDevice}</Alert>}

        <DialogFooter>
          {guarded ? (
            <Button variant="secondary" onClick={() => setConfirmDiscard(true)}>
              {t.common.cancel}
            </Button>
          ) : (
            <DialogClose asChild>
              <Button variant="secondary">{t.common.cancel}</Button>
            </DialogClose>
          )}
          <Button type="submit">{equipamento ? l.save : l.saveDevice}</Button>
        </DialogFooter>
      </form>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent size="confirm" title={l.discardTitle} closeLabel={t.versions.close}>
          <p className="text-sm text-muted">{l.discardDescription}</p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">{l.discardKeep}</Button>
            </DialogClose>
            <Button variant="danger" onClick={onClose}>
              {l.discardConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DialogContent>
  )
}
