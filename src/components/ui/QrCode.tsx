import { useMemo } from 'react'
import { encode } from 'uqr'

interface QrCodeProps {
  /** O que o leitor vai "digitar" ao bipar (ex.: o serial). */
  value: string
  /** Nome para leitores de tela (ex.: "QR Code do serial CV49S93"). */
  label: string
  className?: string
}

/**
 * QR Code em SVG, na cor do texto (na etiqueta, preto no branco), com margem branca de 2 módulos.
 * O tamanho vem de quem usa (className / CSS); o desenho acompanha sem perder nitidez.
 */
export function QrCode({ value, label, className }: QrCodeProps) {
  const { size, path } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { size: qr.size, path: d }
  }, [value])
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}
