import { Printer } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { PalletSheet, PalletSheetPreview } from '../../components/ui/PalletSheet'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { palletUrl } from '../../config/stock'
import type { Pallet } from '../../data/estoque-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import type { SummaryLine } from './stock-format'

type Variant = 'identification' | 'summary'

/**
 * Impressão da folha do pallet em A4 deitado: só identificação (logo, código e QR Code) ou
 * identificação + o que tem no pallet. Pré-visualização reduzida na janela.
 */
export function PalletPrintDialog({ pallet, lines }: { pallet: Pallet; lines: SummaryLine[] }) {
  const { t, formatNumber } = useI18n()
  const p = t.stock.print
  const [variant, setVariant] = useState<Variant>('identification')
  const qrLabel = fill(p.qrLabel, { code: pallet.code })

  const sheet = (
    <PalletSheet
      code={pallet.code}
      qrValue={palletUrl(pallet.code)}
      qrLabel={qrLabel}
      caption={p.caption}
      summary={
        variant === 'summary'
          ? { title: p.summaryTitle, empty: p.empty, lines: lines.map((l) => ({ label: l.label, count: formatNumber(l.units) })) }
          : undefined
      }
    />
  )

  function print() {
    // só a folha sai no papel (ver index.css)
    document.body.classList.add('dw-printing')
    const done = () => document.body.classList.remove('dw-printing')
    window.addEventListener('afterprint', done, { once: true })
    window.print()
  }

  return (
    <DialogContent title={p.title} description={fill(p.description, { code: pallet.code })} closeLabel={t.versions.close}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink">{p.variant}</span>
          <SegmentedControl
            label={p.variant}
            value={variant}
            onChange={setVariant}
            options={[
              { value: 'identification', label: p.identification },
              { value: 'summary', label: p.withSummary },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink">{p.preview}</span>
          <PalletSheetPreview label={p.preview}>{sheet}</PalletSheetPreview>
        </div>
        <Alert tone="info">{p.hint}</Alert>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button icon={<Printer className="size-4" aria-hidden />} onClick={print}>
          {p.print}
        </Button>
      </DialogFooter>

      {createPortal(
        <div className="dw-print" aria-hidden>
          <style>{'@page { size: A4 landscape; margin: 0; }'}</style>
          {sheet}
        </div>,
        document.body,
      )}
    </DialogContent>
  )
}
