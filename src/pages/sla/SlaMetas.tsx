import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { DurationInput } from '../../components/ui/DurationInput'
import { PROCESSING_STAGES, SLA_PAUSE_STAGE, type ProcessingStage } from '../../config/processing'
import { categoryStages, useClientes } from '../../data/clientes-context'
import { globalTargetMinutes, useSla, type GlobalMode, type SlaTarget, type SlaUnit } from '../../data/sla-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { formatDuration } from './describe'

/** Meta como está no formulário: o número digitado (vazio = sem meta) e a unidade. */
type Draft = { value: string; unit: SlaUnit }

/** `dec` = separador decimal do idioma (vírgula em português). */
const toDraft = (dec: string, t?: SlaTarget): Draft => ({ value: t ? String(t.value).replace('.', dec) : '', unit: t?.unit ?? 'hours' })
/** Número com vírgula ou ponto. */
const parse = (d: Draft) => Number(d.value.replace(',', '.'))
const toTarget = (d: Draft): SlaTarget | undefined => (d.value.trim() ? { value: parse(d), unit: d.unit } : undefined)
const invalid = (d: Draft) => d.value.trim() !== '' && !(parse(d) > 0)

/** Campo da meta: número + unidade (horas úteis ou dias úteis). */
function TargetInput({
  label,
  draft,
  onChange,
  disabled,
  error,
}: {
  label: string
  draft: Draft
  onChange: (d: Draft) => void
  disabled: boolean
  error?: boolean
}) {
  const { t } = useI18n()
  const s = t.sla
  return (
    <DurationInput<SlaUnit>
      label={label}
      value={draft.value}
      onValueChange={(value) => onChange({ ...draft, value })}
      unit={draft.unit}
      onUnitChange={(unit) => onChange({ ...draft, unit })}
      unitLabel={fill(s.unitOf, { name: label })}
      units={[
        { value: 'hours', label: s.unitHours },
        { value: 'days', label: s.unitDays },
      ]}
      placeholder={s.noTargetPlaceholder}
      disabled={disabled}
      error={error ? s.invalidNumber : undefined}
    />
  )
}

/** Aba Metas: meta de tempo útil de cada etapa e a meta global do lote. */
export function SlaMetas({ editable }: { editable: boolean }) {
  const { t, formatNumber } = useI18n()
  const sla = useSla()
  const { categories, categoryLabel } = useClientes()
  const s = t.sla
  const dec = formatNumber(1.5).replace(/\d/g, '') || ','
  const [drafts, setDrafts] = useState<Record<ProcessingStage, Draft>>(
    () => Object.fromEntries(PROCESSING_STAGES.map((st) => [st, toDraft(dec, sla.targets[st])])) as Record<ProcessingStage, Draft>,
  )
  const [mode, setMode] = useState<GlobalMode>(sla.globalMode)
  const [fixed, setFixed] = useState<Draft>(toDraft(dec, sla.globalFixed))
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState(false)

  const targets = Object.fromEntries(PROCESSING_STAGES.map((st) => [st, toTarget(drafts[st])])) as Partial<
    Record<ProcessingStage, SlaTarget>
  >
  const stageError = PROCESSING_STAGES.some((st) => invalid(drafts[st]))
  const hasError = stageError || (mode === 'fixed' && (invalid(fixed) || !fixed.value.trim()))
  // soma pelas etapas padrão de cada categoria; com algum número errado, não dá para somar
  const sums = categories.map((c) => ({
    id: c.id,
    sum: stageError ? undefined : globalTargetMinutes({ targets, globalMode: 'sum' }, sla.dayMinutes, categoryStages(c)),
  }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setSaved(false)
    if (hasError) return
    const result = sla.setTargets(targets, mode, mode === 'fixed' ? toTarget(fixed) : undefined)
    if (result.ok) setSaved(true)
  }

  const change = (st: ProcessingStage, d: Draft) => {
    setDrafts((prev) => ({ ...prev, [st]: d }))
    setSaved(false)
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
      <Alert tone="info">{fill(s.dayNote, { day: formatDuration(sla.dayMinutes, t, { formatNumber }) })}</Alert>

      <Card>
        <CardHeader title={s.stagesTitle} description={s.stagesDescription} />
        <ul className="divide-y divide-border">
          {PROCESSING_STAGES.map((st, i) => (
            <li key={st} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium text-ink">
                <span className="mr-2 text-subtle tabular-nums">{formatNumber(i + 1)}.</span>
                {t.lotes.stages[st]}
              </span>
              {st === SLA_PAUSE_STAGE ? (
                <span className="text-sm text-muted sm:max-w-xs sm:text-right">{s.pauseNote}</span>
              ) : (
                <TargetInput
                  label={t.lotes.stages[st]}
                  draft={drafts[st]}
                  onChange={(d) => change(st, d)}
                  disabled={!editable}
                  error={submitted && invalid(drafts[st])}
                />
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader title={s.globalTitle} description={s.globalDescription} />
        <div className="flex flex-col gap-3 p-5">
          <SegmentedControl<GlobalMode>
            label={s.globalTitle}
            value={mode}
            onChange={(m) => {
              setMode(m)
              setSaved(false)
            }}
            options={[
              { value: 'sum', label: s.globalSum },
              { value: 'fixed', label: s.globalFixed },
            ]}
            disabled={!editable}
            className="w-full max-w-md"
          />
          {mode === 'sum' ? (
            <div className="flex flex-col gap-1.5 text-sm text-muted">
              <p>{s.globalSumNote}</p>
              <ul className="flex flex-col gap-1">
                {sums.map(({ id, sum }) => (
                  <li key={id}>
                    <span className="font-medium text-ink">{categoryLabel(id)}:</span>{' '}
                    {sum === undefined
                      ? s.globalSumIncomplete
                      : fill(s.globalSumValue, { value: formatDuration(sum, t, { formatNumber }) })}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <TargetInput
              label={s.globalFixed}
              draft={fixed}
              onChange={(d) => {
                setFixed(d)
                setSaved(false)
              }}
              disabled={!editable}
              error={submitted && (invalid(fixed) || !fixed.value.trim())}
            />
          )}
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
