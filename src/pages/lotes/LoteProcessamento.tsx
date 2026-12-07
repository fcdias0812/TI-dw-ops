import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog, DialogContent } from '../../components/ui/Dialog'
import { ScanField } from '../../components/ui/ScanField'
import { Timeline } from '../../components/ui/Timeline'
import { findConferido, findSheetRow } from '../../data/device-lookup'
import { nameIn, useDevices } from '../../data/devices-context'
import { CHECK_IN_STAGES, GRADING_STAGE, PHOTO_STAGE, SANITIZATION_STAGE, TIMED_STAGES } from '../../config/processing'
import { useClientes } from '../../data/clientes-context'
import {
  currentStage,
  gradingStatus,
  loteRoute,
  photoStatus,
  sanitizationStatus,
  timerStatus,
  useLotes,
  type Equipamento,
  type Lote,
} from '../../data/lotes-context'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { loteSla } from '../../lib/lote-sla'
import { useNow } from '../../lib/use-now'
import { formatDuration } from '../sla/describe'
import { RemoveDialog } from '../sla/RemoveDialog'
import { DeviceDocsDialog } from './DeviceDocsDialog'
import { EquipamentoDialog, type ScanResult } from './EquipamentoDialog'
import { EquipamentosList } from './EquipamentosList'
import { GradeDialog } from './GradeDialog'
import { GradingCard } from './GradingCard'
import { LabelPrintDialog } from './LabelPrintDialog'
import { PhotoCard } from './PhotoCard'
import { SanitizacaoDocs } from './SanitizacaoDocs'
import { SheetsCard } from './SheetsCard'
import { StageTimerCard } from './StageTimerCard'
import { StageControls } from './StageControls'

interface LoteProcessamentoProps {
  lote: Lote
  /** Cargo com permissão Editar: pode conferir (bipar) equipamentos. */
  editable: boolean
}

/**
 * Aba Processamento do lote: linha do tempo (todo lote começa na Conferência),
 * o campo de bipar e a lista de equipamentos conferidos.
 */
export function LoteProcessamento({ lote, editable }: LoteProcessamentoProps) {
  const { t, lang, formatNumber } = useI18n()
  const sla = useSla()
  const now = useNow()
  const { types } = useDevices()
  const { removeEquipamento } = useLotes()
  const l = t.lotes
  const d = t.devices
  // só as categorias ativas aparecem para bipar
  const activeTypes = types.filter((x) => x.active)
  const [chosen, setCategory] = useState('notebook')
  const category = activeTypes.some((x) => x.id === chosen) ? chosen : (activeTypes[0]?.id ?? '')
  const withImei = !!activeTypes.find((x) => x.id === category)?.fields.includes('imei')
  const [value, setValue] = useState('')
  const [scanError, setScanError] = useState<string>()
  const [scan, setScan] = useState<ScanResult | null>(null)
  /** Aviso depois de salvar ou excluir (lido pelo leitor de tela). */
  const [notice, setNotice] = useState<string | null>(null)
  /** Equipamento aberto pela lista para corrigir. */
  const [editing, setEditing] = useState<Equipamento | null>(null)
  /** Equipamento que vai ser excluído (confirmação aberta). */
  const [removing, setRemoving] = useState<Equipamento | null>(null)
  /** Janela de bipar um equipamento que ficou de fora (depois da conferência). */
  const [adding, setAdding] = useState(false)
  /** Documentos de um equipamento (other = envio do SSD sanitizado em outro equipamento). */
  const [docsOf, setDocsOf] = useState<{ id: string; other: boolean } | null>(null)
  /** Equipamento aberto para gradear (etapa Testes + Grade). */
  const [gradingId, setGradingId] = useState<string | null>(null)
  const [gradeNotice, setGradeNotice] = useState<string | null>(null)
  /** Equipamento cuja etiqueta vai ser impressa (uma por vez). */
  const [labelOf, setLabelOf] = useState<Equipamento | null>(null)
  const { clientes } = useClientes()
  const inputRef = useRef<HTMLInputElement>(null)
  const gradeInputRef = useRef<HTMLInputElement>(null)
  const equipamentos = lote.equipamentos ?? []

  const stage = currentStage(lote)
  const finished = !!lote.finishedAt
  const route = loteRoute(lote)
  // o card de bipar só nas etapas de conferência; depois, pelo botão Adicionar equipamento
  const checkIn = !finished && CHECK_IN_STAGES.includes(stage)
  const atSanitization = !finished && stage === SANITIZATION_STAGE
  // a coluna de documentos aparece a partir da etapa de sanitização
  const sanitizationAt = route.indexOf(SANITIZATION_STAGE)
  const showDocs = sanitizationAt >= 0 && (finished || route.indexOf(stage) >= sanitizationAt)
  const docStatus = sanitizationStatus(lote)
  const docsDevice = docsOf ? equipamentos.find((e) => e.id === docsOf.id) : undefined
  // etapas com cronômetro por equipamento (bipar a etiqueta começa e para)
  const atTimed = !finished && TIMED_STAGES.includes(stage)
  const timersRunning = atTimed && timerStatus(lote, stage).running.length > 0
  // nas Fotos o cronômetro anda com a janela das fotos (card próprio, pela câmera do celular)
  const atPhotos = !finished && stage === PHOTO_STAGE
  // a etiqueta existe a partir da etapa de sanitização
  const showLabels = sanitizationAt >= 0 && (finished || route.indexOf(stage) >= sanitizationAt)
  const atGrading = !finished && stage === GRADING_STAGE
  // a coluna da grade aparece a partir da etapa Testes + Grade
  const gradingAt = route.indexOf(GRADING_STAGE)
  const showGrades = gradingAt >= 0 && (finished || route.indexOf(stage) >= gradingAt)
  const gradingDevice = gradingId ? equipamentos.find((e) => e.id === gradingId) : undefined
  const clientName = clientes.find((c) => c.id === lote.clienteId)?.name ?? '—'

  function closeGrading(saved?: string) {
    setGradingId(null)
    if (saved) setGradeNotice(saved)
    // de volta ao campo de bipar, pronto para o próximo
    window.setTimeout(() => gradeInputRef.current?.focus(), 0)
  }

  function search() {
    setNotice(null)
    const code = value.trim()
    if (!code) {
      setScanError(l.scanEmpty)
      return
    }
    if (!category) {
      setScanError(l.noActiveCategory)
      return
    }
    if (findConferido(equipamentos, code)) {
      setScanError(fill(l.duplicate, { value: code }))
      return
    }
    setScanError(undefined)
    setAdding(false)
    setScan({
      category,
      value: code,
      row: findSheetRow(lote.spreadsheet, code, withImei),
    })
  }

  function closeDialog() {
    setScan(null)
    // de volta ao campo, pronto para o próximo (a janela devolve o foco antes; isto vem depois)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const count = equipamentos.length
  const times = loteSla(lote, sla, now)

  // campo de bipar: no card da conferência ou na janela Adicionar equipamento
  const scanField = (
    <ScanField
      kindLabel={d.category}
      kind={category}
      onKindChange={setCategory}
      kindOptions={activeTypes.map((x) => ({ value: x.id, label: nameIn(x.name, lang) }))}
      label={withImei ? l.scanLabelImei : l.scanLabel}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        setScanError(undefined)
      }}
      buttonLabel={l.scanButton}
      onSubmit={search}
      error={scanError}
      inputRef={inputRef}
    />
  )

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title={l.timelineTitle} description={l.timelineDescription} />
        <div className="p-5">
          <Timeline
            label={l.timelineTitle}
            current={times.stages.findIndex((s) => s.stage === times.current)}
            finished={times.finished}
            items={times.stages.map((s) => ({
              id: s.stage,
              title: l.stages[s.stage],
              // tempo útil de quem já passou pela etapa
              description: s.firstFrom ? formatDuration(s.minutes, t, { formatNumber }) : undefined,
            }))}
          />
        </div>
        <div className="border-t border-border p-5">
          <StageControls
            lote={lote}
            extra={
              editable &&
              !finished &&
              !checkIn && (
                <Button
                  variant="secondary"
                  icon={<Plus className="size-4" aria-hidden />}
                  onClick={() => {
                    setNotice(null)
                    setScanError(undefined)
                    setAdding(true)
                  }}
                >
                  {l.addDevice}
                </Button>
              )
            }
            advanceBlocked={
              timersRunning
                ? t.timer.advanceBlocked
                : atSanitization && !docStatus.ready
                  ? t.docs.advanceBlocked
                  : atGrading && !gradingStatus(lote).done
                    ? t.grading.advanceBlocked
                    : atPhotos && !photoStatus(lote).ready
                      ? t.photos.advanceBlocked
                      : undefined
            }
          />
        </div>
      </Card>

      {editable && checkIn && (
        <Card>
          <CardHeader title={l.checkInTitle} description={l.checkInDescription} />
          <div className="flex flex-col gap-3 p-5">
            {!lote.spreadsheet && <Alert tone="info">{l.noSpreadsheetNote}</Alert>}
            {scanField}
            <p className="min-h-5 text-sm text-success-ink" aria-live="polite">
              {notice}
            </p>
          </div>
        </Card>
      )}

      {atTimed && !atPhotos && <StageTimerCard lote={lote} stage={stage} editable={editable} />}

      {atPhotos && <PhotoCard lote={lote} editable={editable} />}

      {atSanitization && <SanitizacaoDocs lote={lote} editable={editable} />}

      {atGrading && (
        <GradingCard
          lote={lote}
          editable={editable}
          notice={gradeNotice}
          inputRef={gradeInputRef}
          onOpen={(id) => {
            setGradeNotice(null)
            setGradingId(id)
          }}
        />
      )}

      <Card>
        <CardHeader
          title={l.devicesTitle}
          description={count === 1 ? l.devicesCountOne : fill(l.devicesCount, { count: formatNumber(count) })}
        />
        <div className="flex flex-col gap-3 p-5">
          {!checkIn && notice && (
            <p className="text-sm text-success-ink" aria-live="polite">
              {notice}
            </p>
          )}
          <EquipamentosList
            equipamentos={equipamentos}
            onOpen={editable ? setEditing : undefined}
            onRemove={editable ? setRemoving : undefined}
            docs={showDocs ? docStatus : undefined}
            onDocs={showDocs ? (e, other) => setDocsOf({ id: e.id, other }) : undefined}
            canSendDocs={editable && atSanitization}
            grades={showGrades}
            onLabel={showLabels ? setLabelOf : undefined}
            onGrade={
              editable && atGrading
                ? (e) => {
                    setGradeNotice(null)
                    setGradingId(e.id)
                  }
                : undefined
            }
          />
        </div>
      </Card>

      <SheetsCard lote={lote} />

      <Dialog open={adding} onOpenChange={setAdding}>
        {adding && (
          <DialogContent title={l.addDevice} description={l.addDeviceDescription} closeLabel={t.versions.close}>
            {scanField}
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!docsDevice} onOpenChange={(open) => !open && setDocsOf(null)}>
        {docsDevice && docsOf && (
          <DeviceDocsDialog
            lote={lote}
            equipamento={docsDevice}
            canChange={editable && atSanitization}
            lockedNote={editable ? fill(t.docs.lockedAfterStage, { stage: l.stages[SANITIZATION_STAGE] }) : undefined}
            other={docsOf.other}
          />
        )}
      </Dialog>

      <Dialog open={!!labelOf} onOpenChange={(open) => !open && setLabelOf(null)}>
        {labelOf && <LabelPrintDialog lote={lote} equipamento={labelOf} />}
      </Dialog>

      <Dialog open={!!gradingDevice} onOpenChange={(open) => !open && closeGrading()}>
        {gradingDevice && (
          <GradeDialog
            key={gradingDevice.id}
            lote={lote}
            equipamento={gradingDevice}
            clientName={clientName}
            onClose={closeGrading}
            onNext={(id, saved) => {
              setGradeNotice(saved)
              setGradingId(id)
            }}
          />
        )}
      </Dialog>

      <Dialog open={scan !== null} onOpenChange={(open) => !open && closeDialog()}>
        {scan && (
          <EquipamentoDialog
            key={`${scan.category}|${scan.value}`}
            lote={lote}
            scan={scan}
            onClose={closeDialog}
            onSaved={(serial) => {
              setValue('')
              setNotice(fill(l.deviceSaved, { serial }))
              closeDialog()
            }}
          />
        )}
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <EquipamentoDialog
            key={editing.id}
            lote={lote}
            equipamento={editing}
            onClose={() => setEditing(null)}
            onSaved={(serial) => {
              setNotice(fill(l.deviceSaved, { serial }))
              setEditing(null)
            }}
          />
        )}
      </Dialog>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        {removing && (
          <RemoveDialog
            title={l.removeDeviceTitle}
            message={fill(l.removeDeviceConfirm, { serial: removing.info.serial ?? '—', code: lote.code })}
            onConfirm={() => {
              if (!removeEquipamento(lote.id, removing.id).ok) return
              setNotice(fill(l.deviceRemoved, { serial: removing.info.serial ?? '—' }))
              setRemoving(null)
            }}
          />
        )}
      </Dialog>
    </div>
  )
}
