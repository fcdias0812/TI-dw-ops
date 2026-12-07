import { Printer } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DeviceLabel } from '../../components/ui/DeviceLabel'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { DEFAULT_LABEL_SIZE, LABEL_MAX, LABEL_MIN, LABEL_SIZE_KEY, type LabelSize } from '../../config/labels'
import type { Equipamento, Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { usePersistentState } from '../../lib/use-persistent-state'

/** Medida digitada (aceita vírgula); fora do limite = inválida. */
function parseMm(v: string) {
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) && n >= LABEL_MIN && n <= LABEL_MAX ? n : null
}

/**
 * Impressão da etiqueta de um equipamento (QR Code + serial, marca e modelo, lote),
 * no tamanho da etiqueta da impressora térmica (guardado neste computador).
 * Uma etiqueta por vez: cada equipamento é impresso quando chega a vez dele.
 */
export function LabelPrintDialog({ lote, equipamento }: { lote: Lote; equipamento: Equipamento }) {
  const { t, formatNumber } = useI18n()
  const b = t.label
  const [saved, setSaved] = usePersistentState<LabelSize>(LABEL_SIZE_KEY, DEFAULT_LABEL_SIZE)
  const [width, setWidth] = useState(String(saved.width))
  const [height, setHeight] = useState(String(saved.height))
  const w = parseMm(width)
  const h = parseMm(height)
  const size: LabelSize = { width: w ?? saved.width, height: h ?? saved.height }
  const sizeError = fill(b.sizeError, { min: formatNumber(LABEL_MIN), max: formatNumber(LABEL_MAX) })
  const code = equipamento.info.serial ?? equipamento.info.imei ?? '—'
  const lines = [[equipamento.info.marca, equipamento.info.modelo].filter(Boolean).join(' '), fill(b.lot, { code: lote.code })]

  function print() {
    if (w === null || h === null) return
    // só a área das etiquetas sai no papel (ver index.css)
    document.body.classList.add('dw-printing')
    const done = () => document.body.classList.remove('dw-printing')
    window.addEventListener('afterprint', done, { once: true })
    window.print()
  }

  return (
    <DialogContent
      title={b.dialogTitle}
      description={fill(b.dialogDescription, { code: lote.code, serial: code })}
      closeLabel={t.versions.close}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <Field
              label={b.width}
              inputMode="decimal"
              value={width}
              onChange={(e) => {
                setWidth(e.target.value)
                const n = parseMm(e.target.value)
                if (n !== null) setSaved((prev) => ({ ...prev, width: n }))
              }}
              error={w === null ? sizeError : undefined}
            />
            <Field
              label={b.height}
              inputMode="decimal"
              value={height}
              onChange={(e) => {
                setHeight(e.target.value)
                const n = parseMm(e.target.value)
                if (n !== null) setSaved((prev) => ({ ...prev, height: n }))
              }}
              error={h === null ? sizeError : undefined}
            />
          </div>
          <p className="text-xs text-subtle">{b.sizeHint}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink">{b.preview}</span>
          <div className="max-w-full overflow-x-auto">
            <div className="inline-block rounded-lg border border-border">
              <DeviceLabel code={code} lines={lines} size={size} qrLabel={code} />
            </div>
          </div>
        </div>

        <Alert tone="info">{b.printerHint}</Alert>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button icon={<Printer className="size-4" aria-hidden />} onClick={print} disabled={w === null || h === null}>
          {b.print}
        </Button>
      </DialogFooter>

      {createPortal(
        <div className="dw-print" aria-hidden>
          <style>{`@page { size: ${size.width}mm ${size.height}mm; margin: 0; }`}</style>
          <DeviceLabel code={code} lines={lines} size={size} qrLabel={code} />
        </div>,
        document.body,
      )}
    </DialogContent>
  )
}
