import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Checkbox } from '../../components/ui/CheckList'
import { Field } from '../../components/ui/Field'
import { Tooltip } from '../../components/ui/Tooltip'
import { useSla } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { clockMinutes, minutesPerDay, type WorkBreak, type WorkSchedule } from '../../lib/business-time'
import { fill } from '../../lib/fill'
import { formatDuration } from './describe'

/** Segunda a domingo (0 = domingo vai para o fim). */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

/** Aba Expediente: dias e horário de trabalho, com as pausas (café, almoço) que não contam. */
export function SlaExpediente({ editable }: { editable: boolean }) {
  const { t, formatNumber, weekdayName } = useI18n()
  const sla = useSla()
  const s = t.sla
  const [draft, setDraft] = useState<WorkSchedule>(sla.schedule)
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState(false)

  const update = (next: Partial<WorkSchedule>) => {
    setDraft((prev) => ({ ...prev, ...next }))
    setSaved(false)
  }
  const setBreak = (i: number, b: Partial<WorkBreak>) => update({ breaks: draft.breaks.map((x, j) => (j === i ? { ...x, ...b } : x)) })

  const hoursOk = CLOCK.test(draft.start) && CLOCK.test(draft.end) && clockMinutes(draft.end) > clockMinutes(draft.start)
  const breakOk = (b: WorkBreak) => CLOCK.test(b.from) && CLOCK.test(b.to) && clockMinutes(b.to) > clockMinutes(b.from)
  const valid = hoursOk && draft.breaks.every(breakOk)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setSaved(false)
    if (!valid) return
    if (sla.setSchedule(draft).ok) setSaved(true)
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
      <Card>
        <CardHeader title={s.daysTitle} description={s.daysDescription} />
        <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-4 lg:grid-cols-7">
          {WEEK.map((d) => (
            <Checkbox
              key={d}
              label={weekdayName(d)}
              checked={draft.days.includes(d)}
              disabled={!editable}
              onChange={(on) => update({ days: on ? [...draft.days, d] : draft.days.filter((x) => x !== d) })}
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title={s.hoursTitle} description={s.hoursDescription} />
        <div className="flex flex-col gap-5 p-5">
          <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
            <Field
              label={s.start}
              type="time"
              value={draft.start}
              onChange={(e) => update({ start: e.target.value })}
              disabled={!editable}
              required
            />
            <Field
              label={s.end}
              type="time"
              value={draft.end}
              onChange={(e) => update({ end: e.target.value })}
              disabled={!editable}
              required
              error={submitted && !hoursOk ? s.endBeforeStart : undefined}
            />
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-medium text-ink">{s.breaksTitle}</legend>
            {draft.breaks.length === 0 && <p className="text-sm text-subtle">{s.noBreaks}</p>}
            {draft.breaks.map((b, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-2 gap-4 sm:max-w-sm">
                  <Field
                    label={fill(s.breakFrom, { n: formatNumber(i + 1) })}
                    type="time"
                    value={b.from}
                    onChange={(e) => setBreak(i, { from: e.target.value })}
                    disabled={!editable}
                  />
                  <Field
                    label={s.breakTo}
                    type="time"
                    value={b.to}
                    onChange={(e) => setBreak(i, { to: e.target.value })}
                    disabled={!editable}
                    error={submitted && !breakOk(b) ? s.endBeforeStart : undefined}
                  />
                </div>
                {editable && (
                  <Tooltip content={s.removeBreak}>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={fill(s.removeBreakN, { n: formatNumber(i + 1) })}
                      onClick={() => update({ breaks: draft.breaks.filter((_, j) => j !== i) })}
                      className={submitted && !breakOk(b) ? 'mb-6' : 'mb-1'}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </Tooltip>
                )}
              </div>
            ))}
            {editable && (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="size-4" aria-hidden />}
                  onClick={() => update({ breaks: [...draft.breaks, { from: '12:00', to: '13:00' }] })}
                >
                  {s.addBreak}
                </Button>
              </div>
            )}
          </fieldset>

          {valid && <Alert tone="info">{fill(s.dayTotal, { day: formatDuration(minutesPerDay(draft), t, { formatNumber }) })}</Alert>}
        </div>
      </Card>

      {editable && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <p className="text-sm text-success-ink" aria-live="polite">
            {saved && s.saved}
          </p>
          <Button type="submit">{s.save}</Button>
        </div>
      )}
    </form>
  )
}
