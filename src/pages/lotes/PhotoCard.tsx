import { ScanQrCode } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { TimerList } from '../../components/ui/TimerList'
import { PHOTO_STAGE, skipReason } from '../../config/processing'
import { findConferido } from '../../data/device-lookup'
import { useDevices } from '../../data/devices-context'
import { photoStatus, runningTimer, timerStatus, useLotes, type Equipamento, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { PhotoDialog } from './PhotoDialog'
import { QrScanDialog } from './QrScanDialog'

/**
 * Etapa Fotos (pelo celular): o botão abre a câmera para escanear o QR Code da
 * etiqueta; achando o equipamento, o cronômetro dele começa (ou volta de onde
 * parou) e abre a janela das 3 fotos. Só notebooks e MacBooks de grade AA, A e A-.
 */
export function PhotoCard({ lote, editable }: { lote: Lote; editable: boolean }) {
  const { t, formatNumber } = useI18n()
  const { user } = useAuth()
  const { toggleTimer } = useLotes()
  const { typeName } = useDevices()
  const p = t.photos
  const m = t.timer
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string>()
  const [openId, setOpenId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ text: string; done: boolean } | null>(null)
  const status = photoStatus(lote)
  const timers = timerStatus(lote, PHOTO_STAGE)
  const serialOf = (e: Equipamento) => e.info.serial ?? e.info.imei ?? '—'

  function handleCode(code: string) {
    if (!user) return
    const found = findConferido(lote.equipamentos, code.trim())
    if (!found) {
      setScanError(fill(p.notFound, { value: code.trim() }))
      return
    }
    const skip = skipReason(found, PHOTO_STAGE)
    if (skip) {
      setScanError(
        skip === 'grade'
          ? fill(m.notResale, { serial: serialOf(found), grade: found.grade ?? '' })
          : fill(p.notPhotoDevice, { serial: serialOf(found), type: typeName(found.category) }),
      )
      return
    }
    // começa o cronômetro (ou continua, se ficou rodando)
    if (!runningTimer(found, PHOTO_STAGE) && !toggleTimer(lote.id, found.id, { id: user.id, name: user.name }).ok) {
      setScanError(m.actionError)
      return
    }
    setScanError(undefined)
    setScanning(false)
    setNotice(null)
    setOpenId(found.id)
  }

  return (
    <Card>
      <CardHeader title={p.title} description={p.description} />
      <div className="flex flex-col gap-4 p-5">
        <div>
          <StatusBadge
            tone={status.total > 0 && status.ready ? 'success' : 'info'}
            label={fill(p.progress, { done: formatNumber(status.done), total: formatNumber(status.total) })}
          />
        </div>
        {editable && (
          <div className="flex flex-col gap-1.5">
            <Button
              icon={<ScanQrCode className="size-5" aria-hidden />}
              onClick={() => {
                setScanError(undefined)
                setScanning(true)
              }}
              className="h-12 w-full text-base sm:w-auto sm:self-start"
            >
              {p.scan}
            </Button>
            <p className={`min-h-5 text-sm ${notice?.done ? 'text-success-ink' : 'text-muted'}`} aria-live="polite">
              {notice?.text}
            </p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">{fill(m.runningTitle, { count: formatNumber(timers.running.length) })}</h3>
          <TimerList
            items={timers.running.map(({ equipamento: e, timer }) => ({
              id: e.id,
              title: serialOf(e),
              subtitle: [e.info.marca, e.info.modelo].filter(Boolean).join(' ') || undefined,
              by: fill(m.startedBy, { name: timer.by.name }),
              since: timer.from,
              timerLabel: fill(m.timerLabel, { serial: serialOf(e) }),
              stopLabel: fill(m.stopLabel, { serial: serialOf(e) }),
            }))}
            stopText={m.stop}
            onStop={
              editable && user
                ? (id) => {
                    toggleTimer(lote.id, id, { id: user.id, name: user.name })
                  }
                : undefined
            }
            empty={m.runningEmpty}
          />
        </div>
      </div>

      <Dialog open={scanning} onOpenChange={setScanning}>
        {scanning && <QrScanDialog onCode={handleCode} error={scanError} onRetry={() => setScanError(undefined)} />}
      </Dialog>

      <Dialog open={!!openId}>
        {openId && (
          <PhotoDialog
            lote={lote}
            equipamentoId={openId}
            onClose={(result, missing) => {
              const e = lote.equipamentos?.find((x) => x.id === openId)
              const serial = e ? serialOf(e) : ''
              setOpenId(null)
              setNotice(
                result === 'done'
                  ? { text: fill(p.done, { serial }), done: true }
                  : { text: fill(p.paused, { serial, count: formatNumber(missing) }), done: false },
              )
            }}
          />
        )}
      </Dialog>
    </Card>
  )
}
