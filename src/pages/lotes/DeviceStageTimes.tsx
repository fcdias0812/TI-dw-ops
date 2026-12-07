import { useState } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DetailList } from '../../components/ui/DetailList'
import { PHOTO_STAGE, TIMED_STAGES, skipReason } from '../../config/processing'
import { currentStage, loteRoute, runningTimer, stageTimeMs, useLotes, type Equipamento, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { formatElapsed } from '../../lib/elapsed'
import { fill } from '../../lib/fill'
import { useNow } from '../../lib/use-now'

/**
 * Tempo do equipamento em cada etapa: a conferência (do bipe até salvar) e as etapas
 * cronometradas pela etiqueta. Na etapa atual dá para começar ou parar o cronômetro aqui também.
 */
export function DeviceStageTimes({ lote, equipamento }: { lote: Lote; equipamento: Equipamento }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { toggleTimer } = useLotes()
  const now = useNow(1000)
  const m = t.timer
  const l = t.lotes
  const [failed, setFailed] = useState(false)
  // a janela recebe o equipamento de quando abriu; o cronômetro muda com o lote
  const live = lote.equipamentos?.find((e) => e.id === equipamento.id) ?? equipamento
  const finished = !!lote.finishedAt
  const stage = currentStage(lote)
  const route = loteRoute(lote)
  const upTo = finished ? route.length - 1 : route.indexOf(stage)
  const timed = route.filter((s, i) => TIMED_STAGES.includes(s) && i <= upTo)
  // grade B, C ou D não passa pela Limpeza nem pelas Fotos; só notebook e MacBook tiram fotos
  const skip = (s: (typeof timed)[number]) => skipReason(live, s)
  const atTimed = !finished && TIMED_STAGES.includes(stage)
  const running = atTimed ? runningTimer(live, stage) : undefined
  // nas Fotos o cronômetro anda com a janela das fotos (aqui só dá para parar)
  const canToggle = atTimed && (running ? true : !skip(stage) && stage !== PHOTO_STAGE)
  const checkInMs = live.startedAt ? new Date(live.createdAt).getTime() - new Date(live.startedAt).getTime() : undefined

  function toggle() {
    if (!user) return
    setFailed(!toggleTimer(lote.id, live.id, { id: user.id, name: user.name }).ok)
  }

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{m.stageTimesTitle}</h3>
        {canToggle && (
          <Button variant="secondary" size="sm" onClick={toggle}>
            {running ? m.stop : m.start}
          </Button>
        )}
      </div>
      <p className="-mt-2 text-xs text-subtle">{m.stageTimesHint}</p>
      <DetailList
        items={[
          { label: l.stages.conferencia, value: checkInMs !== undefined ? formatElapsed(checkInMs) : undefined },
          ...timed.map((s) => ({
            label: l.stages[s],
            value: live.timers?.some((x) => x.stage === s) ? (
              formatElapsed(stageTimeMs(live, s, now))
            ) : (
              <span className="font-normal text-subtle">
                {skip(s) === 'grade'
                  ? fill(m.notApplicable, { grade: live.grade ?? '' })
                  : skip(s) === 'category'
                    ? m.notApplicableCategory
                    : m.notTimed}
              </span>
            ),
            hint: runningTimer(live, s) ? m.running : undefined,
          })),
        ]}
      />
      {failed && <Alert tone="danger">{m.actionError}</Alert>}
    </section>
  )
}
