import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DayMonthInput } from '../../components/ui/DayMonthInput'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { LocalizedFields } from '../../components/ui/LocalizedFields'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import type { LocalizedName } from '../../data/devices-context'
import { useSla, type Vacation } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { isoDay, type VacationRule } from '../../lib/business-time'
import { isValidISODate, todayISO } from '../../lib/dates'

type Kind = VacationRule['kind']

/** Janela de cadastrar/editar férias coletivas: todo ano (dia e mês) ou num período só (datas). */
export function VacationFormDialog({ vacation, onDone }: { vacation?: Vacation; onDone: () => void }) {
  const { t } = useI18n()
  const { createVacation, updateVacation } = useSla()
  const s = t.sla
  const rule = vacation?.rule
  const yearly = rule?.kind === 'yearly' ? rule : undefined
  const once = rule?.kind === 'once' ? rule : undefined
  const [name, setName] = useState<LocalizedName>(vacation?.name ?? { 'pt-BR': '' })
  const [kind, setKind] = useState<Kind>(rule?.kind ?? 'yearly')
  const [from, setFrom] = useState({ day: yearly?.fromDay ?? 21, month: yearly?.fromMonth ?? 12 })
  const [to, setTo] = useState({ day: yearly?.toDay ?? 3, month: yearly?.toMonth ?? 1 })
  const [fromDate, setFromDate] = useState(once?.from ?? todayISO())
  const [toDate, setToDate] = useState(once?.to ?? todayISO())
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  // 29/02 vale (só nos anos bissextos)
  const fromOk = isValidISODate(isoDay(2024, from.month, from.day))
  const toOk = isValidISODate(isoDay(2024, to.month, to.day))
  const datesOk = isValidISODate(fromDate) && isValidISODate(toDate) && toDate >= fromDate
  const current: VacationRule | undefined =
    kind === 'yearly'
      ? fromOk && toOk
        ? { kind, fromMonth: from.month, fromDay: from.day, toMonth: to.month, toDay: to.day }
        : undefined
      : datesOk
        ? { kind, from: fromDate, to: toDate }
        : undefined

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name['pt-BR'].trim() || !current) return
    const input = { name, rule: current }
    const result = vacation ? updateVacation(vacation.id, input) : createVacation(input)
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={vacation ? s.editVacationTitle : s.newVacation} description={s.vacationDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <LocalizedFields
          label={s.vacationName}
          value={name}
          onChange={(v) => {
            setName(v)
            setNameTaken(false)
          }}
          required
          error={nameTaken ? s.nameTaken : submitted && !name['pt-BR'].trim() ? s.required : undefined}
          hint={t.dispositivos.nameHint}
        />

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {s.colPeriod}
          </span>
          <SegmentedControl<Kind>
            label={s.colPeriod}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'yearly', label: s.kindYearly },
              { value: 'once', label: s.kindOnce },
            ]}
            className="w-full sm:max-w-sm"
          />
          {kind === 'yearly' ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
              <DayMonthInput
                label={s.periodFrom}
                day={from.day}
                month={from.month}
                onChange={(day, month) => setFrom({ day, month })}
                error={submitted && !fromOk ? s.invalidDay : undefined}
              />
              <DayMonthInput
                label={s.periodTo}
                day={to.day}
                month={to.month}
                onChange={(day, month) => setTo({ day, month })}
                error={submitted && !toOk ? s.invalidDay : undefined}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:max-w-md sm:grid-cols-2">
              <Field label={s.periodFrom} type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <Field
                label={s.periodTo}
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                error={submitted && !datesOk ? s.endBeforeStart : undefined}
              />
            </div>
          )}
          {kind === 'yearly' && <p className="text-xs text-subtle">{s.yearlyHint}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{vacation ? s.save : s.create}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
