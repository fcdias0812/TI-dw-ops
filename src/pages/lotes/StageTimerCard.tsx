import { Printer } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ScanField } from '../../components/ui/ScanField'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { TimerList } from '../../components/ui/TimerList'
import type { ProcessingStage } from '../../config/processing'
import { findConferido } from '../../data/device-lookup'
import { timerStatus, useLotes, type Equipamento, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { formatElapsed } from '../../lib/elapsed'
import { fill } from '../../lib/fill'

interface StageTimerCardProps {
  lote: Lote
  /** Etapa atual do lote (uma das que têm cronômetro). */
  stage: ProcessingStage
  /** Quem pode editar bipa e para; os outros só veem o que está rodando. */
  editable: boolean
  /** Abre a impressão das etiquetas do lote. */
  onPrint: () => void
}

/**
 * Cronômetro da etapa: bipar a etiqueta do equipamento começa o cronômetro dele;
 * bipar de novo para. Vários rodam ao mesmo tempo, e sair da tela não para nada.
 */
export function StageTimerCard({ lote, stage, editable, onPrint }: StageTimerCardProps) {
  const { t, formatNumber } = useI18n()
  const { user } = useAuth()
  const { toggleTimer } = useLotes()
  const m = t.timer
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const status = timerStatus(lote, stage)
  const serialOf = (e: Equipamento) => e.info.serial ?? e.info.imei ?? '—'

  function toggle(e: Equipamento) {
    if (!user) return
    const result = toggleTimer(lote.id, e.id, { id: user.id, name: user.name })
    if (!result.ok) {
      setError(m.actionError)
      return
    }
    setError(undefined)
    const serial = serialOf(e)
    setNotice(result.value.started ? fill(m.started, { serial }) : fill(m.stopped, { serial, time: formatElapsed(result.value.ms) }))
  }

  function scan() {
    const code = value.trim()
    if (!code) {
      setError(m.scanEmpty)
      return
    }
    const found = findConferido(lote.equipamentos, code)
    if (!found) {
      setError(fill(m.notFound, { value: code }))
      return
    }
    setValue('')
    toggle(found)
  }

  return (
    <Card>
      <CardHeader title={`${m.title} · ${t.lotes.stages[stage]}`} description={m.description} />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge
            tone={status.total > 0 && status.done === status.total ? 'success' : 'info'}
            label={fill(m.progress, { done: formatNumber(status.done), total: formatNumber(status.total) })}
          />
          <Button variant="secondary" icon={<Printer className="size-4" aria-hidden />} onClick={onPrint} disabled={status.total === 0}>
            {m.printLabels}
          </Button>
        </div>
        {editable && (
          <div className="flex flex-col gap-1.5">
            <ScanField
              label={m.scanLabel}
              value={value}
              onValueChange={(v) => {
                setValue(v)
                setError(undefined)
              }}
              buttonLabel={m.scanButton}
              onSubmit={scan}
              error={error}
              inputRef={inputRef}
            />
            <p className="min-h-5 text-sm text-success-ink" aria-live="polite">
              {notice}
            </p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">{fill(m.runningTitle, { count: formatNumber(status.running.length) })}</h3>
          <TimerList
            items={status.running.map(({ equipamento: e, timer }) => ({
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
              editable
                ? (id) => {
                    const e = lote.equipamentos?.find((x) => x.id === id)
                    if (e) toggle(e)
                    // de volta ao campo, pronto para o próximo bipe
                    inputRef.current?.focus()
                  }
                : undefined
            }
            empty={m.runningEmpty}
          />
        </div>
      </div>
    </Card>
  )
}
