import { useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CommandList } from '../../components/ui/CommandList'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { PhotoSlot as PhotoSpace } from '../../components/ui/PhotoSlot'
import { Stopwatch } from '../../components/ui/Stopwatch'
import { PHOTO_SLOTS, PHOTO_STAGE, photoGuideOf, type PhotoSlot } from '../../config/processing'
import { photoOf, runningTimer, stageTimeMs, useLotes, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { useImageViewerTexts } from '../../i18n/use-image-viewer'
import { fill } from '../../lib/fill'
import { usePhotoUrls } from './use-photo-urls'

/** Comandos do Terminal da Recuperação do macOS (foto 1 do MacBook). */
const MAC_COMMANDS = ['ioreg -l | grep IOPlatformSerialNumber', 'sysctl -n machdep.cpu.brand_string', 'sysctl hw.memsize'] as const

interface PhotoDialogProps {
  lote: Lote
  equipamentoId: string
  /** Fechou: com as 3 fotos (done) ou faltando (paused, o cronômetro pausa). */
  onClose: (result: 'done' | 'paused', missing: number) => void
}

/**
 * Janela das fotos do equipamento (etapa Fotos, pelo celular): o cronômetro da etapa
 * no topo e os 3 espaços, sempre na mesma ordem, com o que cada foto tem que mostrar.
 * Cada foto é guardada assim que é tirada. Sair antes das 3 pede confirmação e pausa
 * o cronômetro; escanear de novo volta de onde parou.
 */
export function PhotoDialog({ lote, equipamentoId, onClose }: PhotoDialogProps) {
  const { t } = useI18n()
  const viewer = useImageViewerTexts()
  const { user } = useAuth()
  const { setDevicePhoto, toggleTimer } = useLotes()
  const p = t.photos
  const l = t.lotes
  const [busy, setBusy] = useState<PhotoSlot | null>(null)
  const [errors, setErrors] = useState<Partial<Record<PhotoSlot, string>>>({})
  const [confirmLeave, setConfirmLeave] = useState(false)
  const e = lote.equipamentos?.find((x) => x.id === equipamentoId)
  const urls = usePhotoUrls(e?.photos)
  if (!e) return null

  const serial = e.info.serial ?? e.info.imei ?? '—'
  const guide = photoGuideOf(e.category)
  const missing = PHOTO_SLOTS.filter((s) => !photoOf(e, s)).length

  // tempo do equipamento nesta etapa, somando as vezes em que a janela ficou aberta
  const running = runningTimer(e, PHOTO_STAGE)
  const closedMs = stageTimeMs({ ...e, timers: (e.timers ?? []).filter((x) => x.to) }, PHOTO_STAGE, 0)
  const timerLabel = fill(t.timer.stageTimeLabel, { stage: l.stages[PHOTO_STAGE] })
  const stopwatch = running ? (
    <Stopwatch since={new Date(new Date(running.from).getTime() - closedMs).toISOString()} label={timerLabel} />
  ) : (
    <Stopwatch since={new Date(0).toISOString()} until={new Date(closedMs).toISOString()} label={timerLabel} />
  )

  async function pick(slot: PhotoSlot, file: File) {
    if (!user) return
    setBusy(slot)
    setErrors((prev) => ({ ...prev, [slot]: undefined }))
    const result = await setDevicePhoto(lote.id, equipamentoId, slot, file, { id: user.id, name: user.name })
    setBusy(null)
    if (!result.ok) setErrors((prev) => ({ ...prev, [slot]: result.error === 'storageFull' ? l.storageFull : p.saveError }))
  }

  /** Fecha a janela e pausa o cronômetro (o tempo fica guardado). */
  function leave() {
    if (user && running) toggleTimer(lote.id, equipamentoId, { id: user.id, name: user.name })
    onClose(missing === 0 ? 'done' : 'paused', missing)
  }

  const requestClose = () => (missing === 0 ? leave() : setConfirmLeave(true))

  const slots: Record<PhotoSlot, { title: string; body?: ReactNode }> =
    guide === 'mac'
      ? {
          1: {
            title: p.slot1Mac,
            body: (
              <>
                <p>{p.slot1MacHint}</p>
                <CommandList items={MAC_COMMANDS.map((command, i) => ({ command, caption: [p.cmdSerial, p.cmdCpu, p.cmdRam][i] }))} />
              </>
            ),
          },
          2: { title: p.slot2Mac, body: <p>{p.slot2MacHint}</p> },
          3: { title: p.slot3, body: <p>{p.slot3Hint}</p> },
        }
      : {
          1: { title: p.slot1Bios },
          2: { title: p.slot2Bios },
          3: { title: p.slot3, body: <p>{p.slot3Hint}</p> },
        }

  return (
    <DialogContent
      title={serial}
      description={fill(p.dialogDescription, {
        model: [e.info.marca, e.info.modelo].filter(Boolean).join(' ') || '—',
        code: lote.code,
      })}
      closeLabel={t.versions.close}
      onCloseRequest={requestClose}
      headerExtra={stopwatch}
    >
      <div className="flex flex-col gap-4">
        {guide === 'mac' && (
          <Alert tone="info">
            <span className="flex flex-col gap-1">
              <strong>{p.macRecoveryTitle}</strong>
              <span>{p.macIntel}</span>
              <span>{p.macSilicon}</span>
            </span>
          </Alert>
        )}
        {PHOTO_SLOTS.map((slot) => {
          const photo = photoOf(e, slot)
          return (
            <PhotoSpace
              key={slot}
              number={slot}
              title={slots[slot].title}
              src={photo ? urls[photo.fileId] : undefined}
              photoAlt={fill(p.photoAlt, { n: String(slot), serial })}
              onPick={(file) => void pick(slot, file)}
              takeText={p.take}
              retakeText={p.retake}
              doneText={p.taken}
              busy={busy === slot}
              busyText={p.saving}
              error={errors[slot]}
              zoom={viewer}
            >
              {slots[slot].body}
            </PhotoSpace>
          )
        })}
      </div>
      <DialogFooter>
        {missing > 0 && <p className="mr-auto self-center text-sm text-subtle">{fill(p.missing, { count: String(missing) })}</p>}
        <Button variant="secondary" onClick={requestClose}>
          {p.leave}
        </Button>
        <Button onClick={leave} disabled={missing > 0 || busy !== null}>
          {p.finish}
        </Button>
      </DialogFooter>

      <Dialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <DialogContent size="confirm" title={p.leaveTitle} closeLabel={t.versions.close}>
          <p className="text-sm text-muted">{p.leaveDescription}</p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">{p.leaveKeep}</Button>
            </DialogClose>
            <Button variant="danger" onClick={leave}>
              {p.leaveConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DialogContent>
  )
}
