import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Logo } from './Logo'
import { QrCode } from './QrCode'

/** Folha A4 deitada (297 × 210 mm), 1 mm menor: exatamente do tamanho do papel, o navegador pode soltar uma página em branco. */
export const SHEET_WIDTH_MM = 296
export const SHEET_HEIGHT_MM = 209
const PAD = 12

export interface PalletSummaryLine {
  label: string
  count: string
}

interface PalletSheetProps {
  /** Código do pallet (DW-0001). */
  code: string
  /** O que o QR Code abre (a página do pallet no sistema). */
  qrValue: string
  qrLabel: string
  /** Palavra acima do código (ex.: "Pallet"). */
  caption: string
  /** Com resumo: título e linhas (quantidade + o quê), em letras grandes. Sem = só identificação. */
  summary?: { title: string; lines: PalletSummaryLine[]; empty: string }
}

/**
 * Folha do pallet para imprimir em A4 deitado, preto no branco em qualquer tema:
 * - identificação: logo, código bem grande e QR Code grande;
 * - identificação + resumo: logo, código e QR Code menores, e o que tem no pallet em letras grandes.
 * O QR Code abre a página do pallet no sistema (e também pode ser bipado lá dentro).
 */
export function PalletSheet({ code, qrValue, qrLabel, caption, summary }: PalletSheetProps) {
  const inner = SHEET_HEIGHT_MM - PAD * 2
  if (!summary) {
    // QR Code grande à direita; o código ocupa o resto da largura sem encostar nele
    const qr = 125
    return (
      <Sheet>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <Logo variant="colorido" className="h-[22mm] self-start" />
          <div className="flex flex-col">
            <span className="font-semibold" style={{ fontSize: '12mm', lineHeight: 1 }}>
              {caption}
            </span>
            <span className="font-mono font-bold whitespace-nowrap" style={{ fontSize: '27mm', lineHeight: 1.1 }}>
              {code}
            </span>
          </div>
          <span />
        </div>
        <div className="shrink-0 self-center" style={{ width: `${qr}mm`, height: `${qr}mm` }}>
          <QrCode value={qrValue} label={qrLabel} className="block size-full" />
        </div>
      </Sheet>
    )
  }

  // poucas linhas: uma coluna (cabe o nome inteiro); muitas: duas. A letra é a maior que deixa todas caberem.
  const cols = summary.lines.length > 8 ? 2 : 1
  const rows = Math.max(1, Math.ceil(summary.lines.length / cols))
  const listHeight = inner - 70 - 14
  const font = Math.min(11, listHeight / (rows * 1.35))
  return (
    <Sheet column>
      <div className="flex items-start justify-between gap-[8mm]">
        <div className="flex min-w-0 flex-col gap-[4mm]">
          <Logo variant="colorido" className="h-[16mm] self-start" />
          <div className="flex flex-col">
            <span className="font-semibold" style={{ fontSize: '8mm', lineHeight: 1 }}>
              {caption}
            </span>
            <span className="font-mono font-bold whitespace-nowrap" style={{ fontSize: '20mm', lineHeight: 1.1 }}>
              {code}
            </span>
          </div>
        </div>
        <div className="shrink-0" style={{ width: '62mm', height: '62mm' }}>
          <QrCode value={qrValue} label={qrLabel} className="block size-full" />
        </div>
      </div>
      <div className="mt-[6mm] flex min-h-0 flex-1 flex-col border-t-[0.6mm] border-current pt-[4mm]">
        <span className="font-semibold" style={{ fontSize: '7mm', lineHeight: 1.2 }}>
          {summary.title}
        </span>
        {summary.lines.length === 0 ? (
          <span style={{ fontSize: '9mm' }}>{summary.empty}</span>
        ) : (
          <ul className={cols === 2 ? 'mt-[2mm] grid grid-cols-2 gap-x-[10mm]' : 'mt-[2mm] grid grid-cols-1'} style={{ fontSize: `${font}mm`, lineHeight: 1.35 }}>
            {summary.lines.map((line) => (
              <li key={line.label} className="flex min-w-0 gap-[3mm]">
                <span className="shrink-0 font-bold tabular-nums">{line.count}</span>
                <span className="truncate">{line.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  )
}

function Sheet({ children, column }: { children: ReactNode; column?: boolean }) {
  return (
    <div
      className={column ? 'flex flex-col overflow-hidden bg-label text-label-ink' : 'flex gap-[10mm] overflow-hidden bg-label text-label-ink'}
      style={{ width: `${SHEET_WIDTH_MM}mm`, height: `${SHEET_HEIGHT_MM}mm`, padding: `${PAD}mm` }}
    >
      {children}
    </div>
  )
}

/** Pré-visualização da folha na tela: a folha inteira, reduzida para caber na largura que tiver. */
export function PalletSheetPreview({ children, label }: { children: ReactNode; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  useEffect(() => {
    const el = box.current
    if (!el) return
    // 1 mm = 96/25,4 px na tela
    const sheetPx = (SHEET_WIDTH_MM * 96) / 25.4
    // o ResizeObserver já avisa a primeira medida ao começar
    const ro = new ResizeObserver(() => setScale(el.clientWidth / sheetPx))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="relative w-full overflow-hidden rounded-lg border border-border"
      style={{ aspectRatio: `${SHEET_WIDTH_MM} / ${SHEET_HEIGHT_MM}` }}
    >
      <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${scale})` }} aria-hidden>
        {children}
      </div>
    </div>
  )
}
