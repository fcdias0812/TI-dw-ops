import jsQR from 'jsqr'
import { CameraOff, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface QrScannerProps {
  /** Leu um QR Code: a câmera desliga e o texto lido vem aqui. */
  onResult: (text: string) => void
  /** Nome da área da câmera (leitores de tela). */
  label: string
  /** Enquanto a câmera abre. */
  startingText: string
  /** Embaixo da imagem, lendo (ex.: deixe o QR Code dentro do quadrado). */
  hint: string
  /** A pessoa não deixou usar a câmera. */
  deniedText: string
  /** Sem câmera ou fora do https (o navegador não deixa usar). */
  unavailableText: string
}

type State = 'starting' | 'scanning' | 'denied' | 'unavailable'

/** Lado máximo da imagem analisada: menor = mais rápido (o QR da etiqueta é grande o bastante). */
const MAX_SIDE = 640
/** Intervalo entre leituras (ms). */
const EVERY = 150

/** O navegador deixa usar a câmera (fora do https não existe). */
const hasCamera = () => typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'

/**
 * Leitor de QR Code pela câmera do aparelho (a traseira, no celular): abre a câmera
 * na hora, mostra a imagem com um quadrado de mira e lê sozinho. A câmera do navegador
 * só funciona em https (ou no próprio computador); sem ela, a tela mostra o aviso
 * e quem usa digita o código.
 */
export function QrScanner({ onResult, label, startingText, hint, deniedText, unavailableText }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onResultRef = useRef(onResult)
  const [state, setState] = useState<State>(() => (hasCamera() ? 'starting' : 'unavailable'))

  useEffect(() => {
    onResultRef.current = onResult
  })

  useEffect(() => {
    if (!hasCamera()) return
    let stopped = false
    let stream: MediaStream | undefined
    let frame = 0
    let last = 0
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const stop = () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }

    const tick = (time: number) => {
      if (stopped) return
      frame = requestAnimationFrame(tick)
      const video = videoRef.current
      if (!video || !ctx || time - last < EVERY || video.readyState < 2 || !video.videoWidth) return
      last = time
      const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight))
      const w = Math.round(video.videoWidth * scale)
      const h = Math.round(video.videoHeight * scale)
      canvas.width = w
      canvas.height = h
      ctx.drawImage(video, 0, 0, w, h)
      const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
      if (code?.data) {
        stop()
        onResultRef.current(code.data)
      }
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(async (s) => {
        if (stopped) {
          s.getTracks().forEach((track) => track.stop())
          return
        }
        stream = s
        const video = videoRef.current
        if (!video) return
        video.srcObject = s
        await video.play().catch(() => undefined)
        if (stopped) return
        setState('scanning')
        frame = requestAnimationFrame(tick)
      })
      .catch((err: unknown) => {
        if (!stopped) setState(err instanceof DOMException && err.name === 'NotAllowedError' ? 'denied' : 'unavailable')
      })
    return stop
  }, [])

  const failed = state === 'denied' || state === 'unavailable'
  return (
    <div className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={label}
        className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl border border-border bg-black"
      >
        {!failed && <video ref={videoRef} className="size-full object-cover" playsInline muted autoPlay />}
        {state === 'scanning' && (
          // quadrado de mira
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/85 outline-[999px] outline-black/35 outline-solid"
          />
        )}
        {state === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-white">
            <LoaderCircle className="size-6 animate-spin" aria-hidden />
            {startingText}
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-neutral-soft p-6 text-center text-sm text-neutral-ink">
            <CameraOff className="size-8" aria-hidden />
            <p role="alert">{state === 'denied' ? deniedText : unavailableText}</p>
          </div>
        )}
      </div>
      {state === 'scanning' && <p className="text-center text-sm text-muted">{hint}</p>}
    </div>
  )
}
