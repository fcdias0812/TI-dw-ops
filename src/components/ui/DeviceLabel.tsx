import type { LabelSize } from '../../config/labels'
import { QrCode } from './QrCode'

interface DeviceLabelProps {
  /** O que vai no QR Code (o serial ou o IMEI). */
  code: string
  /** Linhas embaixo do código (ex.: marca e modelo, lote). */
  lines: string[]
  size: LabelSize
  /** Nome do QR Code para leitores de tela. */
  qrLabel: string
}

/**
 * Etiqueta do equipamento para impressora térmica: QR Code à esquerda e, à direita,
 * o código em destaque e as linhas de texto. Medidas em milímetros, para sair do
 * tamanho certo na impressão. Preto no branco (sem cor) em qualquer tema.
 */
export function DeviceLabel({ code, lines, size, qrLabel }: DeviceLabelProps) {
  const pad = Math.min(size.width, size.height) * 0.06
  // QR quadrado do tamanho da altura útil (sem passar de metade da largura)
  const qr = Math.min(size.height - pad * 2, size.width / 2)
  // letra pela altura, sem passar do espaço que sobra ao lado do QR
  const textWidth = size.width - qr - pad * 3
  const big = Math.min(size.height * 0.15, textWidth * 0.16)
  const small = Math.min(size.height * 0.11, textWidth * 0.12)
  return (
    <div
      className="flex items-center overflow-hidden bg-label text-label-ink"
      style={{ width: `${size.width}mm`, height: `${size.height}mm`, padding: `${pad}mm`, gap: `${pad}mm` }}
    >
      <div className="shrink-0" style={{ width: `${qr}mm`, height: `${qr}mm` }}>
        <QrCode value={code} label={qrLabel} className="block size-full" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center" style={{ lineHeight: 1.15 }}>
        <span className="font-mono font-bold break-all" style={{ fontSize: `${big}mm` }}>
          {code}
        </span>
        {lines
          .filter((x) => x)
          .map((x) => (
            <span key={x} className="break-words" style={{ fontSize: `${small}mm` }}>
              {x}
            </span>
          ))}
      </div>
    </div>
  )
}
