import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DayMonthInput } from '../../components/ui/DayMonthInput'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { LocalizedFields } from '../../components/ui/LocalizedFields'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Select } from '../../components/ui/Select'
import type { LocalizedName } from '../../data/devices-context'
import { dateOnly } from '../../data/lotes-context'
import { HOLIDAY_SCOPES, useSla, type Holiday, type HolidayScope } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { holidayDate, isoDay, type HolidayRule } from '../../lib/business-time'
import { isValidISODate, todayISO } from '../../lib/dates'
import { fill } from '../../lib/fill'

type Kind = HolidayRule['kind']

/** Janela de cadastrar/editar feriado: nome, tipo e quando cai. */
export function HolidayFormDialog({ holiday, onDone }: { holiday?: Holiday; onDone: () => void }) {
  const { t, formatDate } = useI18n()
  const { createHoliday, updateHoliday } = useSla()
  const s = t.sla
  const rule = holiday?.rule
  const [name, setName] = useState<LocalizedName>(holiday?.name ?? { 'pt-BR': '' })
  const [scope, setScope] = useState<HolidayScope>(holiday?.scope ?? 'empresa')
  const [kind, setKind] = useState<Kind>(rule?.kind ?? 'fixed')
  const [day, setDay] = useState(rule?.kind === 'fixed' ? rule.day : 1)
  const [month, setMonth] = useState(rule?.kind === 'fixed' ? rule.month : 1)
  const [offset, setOffset] = useState(rule?.kind === 'easter' ? String(rule.offset) : '0')
  const [date, setDate] = useState(rule?.kind === 'date' ? rule.date : todayISO())
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  const offsetNum = Number(offset)
  const offsetOk = offset.trim() !== '' && Number.isInteger(offsetNum) && Math.abs(offsetNum) <= 120
  // 29/02 vale (cai só nos anos bissextos)
  const dayOk = isValidISODate(isoDay(2024, month, day))
  const dateOk = isValidISODate(date)
  const valid = kind === 'fixed' ? dayOk : kind === 'easter' ? offsetOk : dateOk
  const current: HolidayRule | undefined = !valid
    ? undefined
    : kind === 'fixed'
      ? { kind, month, day }
      : kind === 'easter'
        ? { kind, offset: offsetNum }
        : { kind, date }
  const year = Number(todayISO().slice(0, 4))
  const preview = current && kind === 'easter' ? holidayDate(current, year) : undefined

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name['pt-BR'].trim() || !current) return
    const input = { name, scope, rule: current }
    const result = holiday ? updateHoliday(holiday.id, input) : createHoliday(input)
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={holiday ? s.editHolidayTitle : s.newHoliday} description={s.holidayDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <LocalizedFields
          label={s.holidayName}
          value={name}
          onChange={(v) => {
            setName(v)
            setNameTaken(false)
          }}
          required
          error={nameTaken ? s.nameTaken : submitted && !name['pt-BR'].trim() ? s.required : undefined}
          hint={t.dispositivos.nameHint}
        />

        <div className="flex flex-col items-start gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {s.colScope}
          </span>
          <Select<HolidayScope>
            label={s.colScope}
            value={scope}
            onChange={setScope}
            options={HOLIDAY_SCOPES.map((x) => ({ value: x, label: s.scopes[x] }))}
            className="h-10 w-full sm:max-w-xs"
          />
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {s.colWhen}
          </span>
          <SegmentedControl<Kind>
            label={s.colWhen}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'fixed', label: s.kindFixed },
              { value: 'easter', label: s.kindEaster },
              { value: 'date', label: s.kindDate },
            ]}
            className="w-full sm:max-w-md"
          />
          {kind === 'fixed' && (
            <DayMonthInput
              label={s.dayMonth}
              day={day}
              month={month}
              onChange={(d, m) => {
                setDay(d)
                setMonth(m)
              }}
              error={submitted && !dayOk ? s.invalidDay : undefined}
            />
          )}
          {kind === 'easter' && (
            <Field
              label={s.easterOffset}
              hint={s.easterOffsetHint}
              type="number"
              step={1}
              value={offset}
              onChange={(e) => setOffset(e.target.value)}
              error={submitted && !offsetOk ? s.invalidOffset : undefined}
              className="sm:max-w-xs"
            />
          )}
          {kind === 'date' && (
            <Field
              label={s.dateLabel}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              error={submitted && !dateOk ? s.invalidDay : undefined}
              className="sm:max-w-xs"
            />
          )}
          {preview && <Alert tone="info">{fill(s.easterPreview, { date: formatDate(dateOnly(preview)) })}</Alert>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{holiday ? s.save : s.create}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
