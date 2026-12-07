import { useMemo, useState } from 'react'
import { BarList } from '../../components/ui/BarList'
import { Card, CardHeader } from '../../components/ui/Card'
import { ALL, FilterSelect } from '../../components/ui/Filters'
import { POWER_QUESTION } from '../../config/sheets'
import { useClientes } from '../../data/clientes-context'
import { nameIn, useDevices, type DeviceQuestion } from '../../data/devices-context'
import { useLotes } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { PeriodFilters } from './common'
import { useDashboard } from './dashboard'
import { devicesOf, gradeCounts, problemCounts } from './metrics'

/** Qualidade: grades dadas e problemas mais comuns na conferência. */
export function QualidadeTab() {
  const { t, lang, formatNumber } = useI18n()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const { types, questions } = useDevices()
  const { period } = useDashboard()
  const d = t.dashboard
  const [cliente, setCliente] = useState(ALL)
  const [type, setType] = useState(ALL)

  const rows = useMemo(
    () =>
      devicesOf(lotes.filter((l) => cliente === ALL || l.clienteId === cliente)).filter((r) => type === ALL || r.e.category === type),
    [lotes, cliente, type],
  )
  const grades = useMemo(() => gradeCounts(rows, period), [rows, period])
  const gradedTotal = grades.reduce((n, g) => n + g.count, 0)
  const problems = useMemo(() => problemCounts(rows, questions, period), [rows, questions, period])

  const percent = (n: number, of: number) => `${formatNumber(Math.round((n / Math.max(1, of)) * 100))}%`
  /** Nome do problema, como na observação das planilhas (ex.: "Não liga", "Sem SSD", "Senha na BIOS"). */
  function problemLabel(q: DeviceQuestion) {
    const text = nameIn(q.text, lang).replace(/[?？]\s*$/, '')
    if (q.id === POWER_QUESTION) return t.sheets.obsPowerOff
    if (q.component) return fill(t.sheets.obsWithout, { name: nameIn(q.component, lang) })
    if (q.block) return text
    return fill(t.sheets.obsNo, { question: text })
  }

  const usedClients = clientes.filter((c) => lotes.some((l) => l.clienteId === c.id))
  const usedTypes = types.filter((x) => lotes.some((l) => (l.equipamentos ?? []).some((e) => e.category === x.id)))

  return (
    <div className="flex flex-col gap-6">
      <PeriodFilters
        extraActive={cliente !== ALL || type !== ALL}
        onClearExtra={() => {
          setCliente(ALL)
          setType(ALL)
        }}
      >
        <FilterSelect label={d.colClient} value={cliente} onChange={setCliente} options={usedClients.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect
          label={d.deviceType}
          value={type}
          onChange={setType}
          options={usedTypes.map((x) => ({ value: x.id, label: nameIn(x.name, lang) }))}
        />
      </PeriodFilters>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={d.gradesTitle} description={fill(d.gradesDescription, { count: formatNumber(gradedTotal) })} />
          <div className="p-5">
            <BarList
              label={d.gradesTitle}
              empty={d.noGrades}
              items={
                gradedTotal === 0
                  ? []
                  : grades.map((g) => ({
                      id: g.grade,
                      label: fill(d.gradeLabel, { grade: g.grade }),
                      value: g.count,
                      valueLabel: `${formatNumber(g.count)} · ${percent(g.count, gradedTotal)}`,
                    }))
              }
            />
          </div>
        </Card>

        <Card>
          <CardHeader title={d.problemsTitle} description={d.problemsDescription} />
          <div className="p-5">
            <BarList
              label={d.problemsTitle}
              empty={d.noProblems}
              items={problems.map((p) => ({
                id: p.question.id,
                label: problemLabel(p.question),
                description: fill(d.problemOf, { count: formatNumber(p.asked) }),
                value: p.count,
                valueLabel: `${formatNumber(p.count)} · ${percent(p.count, p.asked)}`,
              }))}
            />
          </div>
        </Card>
      </div>
    </div>
  )
}
