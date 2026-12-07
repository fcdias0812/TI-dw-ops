import { Download, FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { ProcessingStage } from '../../config/processing'
import type { ColumnMapping } from '../../config/sheets'
import { useClientes, type CategoryTemplate } from '../../data/clientes-context'
import { useDevices } from '../../data/devices-context'
import type { Equipamento, Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { downloadXlsx } from '../../lib/xlsx-fill'
import { buildSheet, reachedStage } from './sheet-export'

interface SheetItem {
  id: string
  name: string
  stage: ProcessingStage
  template?: CategoryTemplate
  mapping: ColumnMapping
  /** Colunas do pré-set (as outras saem do arquivo); sem = todas (Estoque). */
  columns?: string[]
  equipamentos: Equipamento[]
}

/**
 * Planilhas do lote: os pré-sets da categoria do cliente (cada um na sua etapa, ex.:
 * receiving list na Conferência) e a planilha do Estoque. Baixa o modelo preenchido
 * com os equipamentos; fica disponível a partir da etapa da planilha.
 */
export function SheetsCard({ lote }: { lote: Lote }) {
  const { t, formatNumber } = useI18n()
  const { clientes, categories, stockSheet } = useClientes()
  const { types, questions } = useDevices()
  const s = t.sheets
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState(false)

  const cliente = clientes.find((c) => c.id === lote.clienteId)
  const category = categories.find((c) => c.id === cliente?.categoryId)
  const all = lote.equipamentos ?? []

  const presetItems: SheetItem[] = (category?.presets ?? [])
    .filter((p) => p.stage)
    .map((p) => ({ id: p.id, name: p.name, stage: p.stage!, template: category?.template, mapping: p.mapping ?? {}, columns: p.columns, equipamentos: all }))
  const items: SheetItem[] = [
    ...presetItems,
    {
      id: 'stock',
      name: s.stockTitle,
      stage: 'estoque',
      template: stockSheet.template,
      mapping: stockSheet.mapping,
      equipamentos: all.filter((e) => stockSheet.deviceTypes.includes(e.category)),
    },
  ]

  function download(item: SheetItem) {
    if (!item.template) return
    setError(false)
    setBusy(item.id)
    // deixa a tela mostrar "Gerando…" antes do trabalho (é feito no navegador)
    window.setTimeout(() => {
      try {
        const bytes = buildSheet(item.template!, item.mapping, item.equipamentos, {
          lote,
          clienteName: cliente?.name ?? '',
          types,
          questions,
        }, item.columns)
        downloadXlsx(bytes, fill(s.fileName, { code: lote.code, name: item.name }).replace(/[\\/:*?"<>|]/g, '-'))
      } catch {
        setError(true)
      } finally {
        setBusy(null)
      }
    }, 30)
  }

  return (
    <Card>
      <CardHeader title={s.cardTitle} description={s.cardDescription} />
      <div className="flex flex-col gap-3 p-5">
        {error && <Alert tone="danger">{s.error}</Alert>}
        {presetItems.length === 0 && <Alert tone="info">{s.noPresets}</Alert>}
        <ul className="divide-y divide-border rounded-lg border border-border">
          {items.map((item) => {
            const keys = new Set((item.template?.columns.map((c) => c.key) ?? []).filter((k) => !item.columns || item.columns.includes(k)))
            const mapped = Object.keys(item.mapping).filter((k) => keys.has(k)).length
            const reached = reachedStage(lote, item.stage)
            const count = item.equipamentos.length
            const problem = !item.template
              ? item.id === 'stock'
                ? s.stockNotReady
                : s.noMapping
              : mapped === 0
                ? s.noMapping
                : count === 0
                  ? s.noRows
                  : undefined
            const ready = !problem && reached
            return (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <FileSpreadsheet className="size-5 shrink-0 text-subtle" aria-hidden />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">{item.name}</span>
                    <StatusBadge tone={reached ? 'info' : 'neutral'} label={t.lotes.stages[item.stage]} />
                  </span>
                  <span className={problem ? 'text-xs text-warning-ink' : 'text-xs text-subtle'}>
                    {problem ??
                      (!reached
                        ? fill(s.availableFrom, { stage: t.lotes.stages[item.stage] })
                        : count === 1
                          ? s.rowsOne
                          : fill(s.rows, { count: formatNumber(count) }))}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={
                    busy === item.id ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Download className="size-4" aria-hidden />
                    )
                  }
                  disabled={!ready || busy !== null}
                  onClick={() => download(item)}
                  aria-label={`${s.download}: ${item.name}`}
                >
                  {busy === item.id ? s.downloading : s.download}
                </Button>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}
