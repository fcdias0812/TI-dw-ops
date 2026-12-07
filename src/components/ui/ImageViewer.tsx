import { Maximize2, Minus, Plus, X } from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import { useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react'
import { cn } from '../../lib/cn'

export interface ImageViewerLabels {
  /** Botão X. */
  close: string
  zoomIn: string
  zoomOut: string
  /** Volta ao tamanho que cabe na tela. */
  reset: string
  /** Como dar zoom (aparece embaixo, uma linha). */
  hint: string
}

interface ImageViewerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  src: string
  alt: string
  /** Título no topo (ex.: o que a foto mostra). */
  title: string
  labels: ImageViewerLabels
  /** Texto do zoom atual, a partir da porcentagem (ex.: 250 → "250%"). */
  formatZoom: (percent: number) => string
}

const MIN = 1
const MAX = 6
const STEP = 1.6
/** Zoom do toque duplo / clique duplo. */
const DOUBLE = 2.5

type View = { s: number; x: number; y: number }
type Point = { x: number; y: number }
const FIT: View = { s: 1, x: 0, y: 0 }

/**
 * Foto em tela cheia, com fundo escuro, para ver detalhes. Zoom com dois dedos, roda do
 * mouse (ou pinça do touchpad), toque duplo e botões + e −; com zoom, arrastar move a foto.
 * Fecha com o X ou Esc.
 */
export function ImageViewer({ open, onOpenChange, src, alt, title, labels, formatZoom }: ImageViewerProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="animate-fade fixed inset-0 z-[60] bg-black" />
        <D.Content
          className="fixed inset-0 z-[60] flex flex-col text-white focus:outline-none"
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            ;(e.currentTarget as HTMLElement).focus()
          }}
        >
          {/* a cada foto aberta, começa do tamanho que cabe na tela */}
          {open && <Viewer key={src} src={src} alt={alt} title={title} labels={labels} formatZoom={formatZoom} />}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

function Viewer({ src, alt, title, labels, formatZoom }: Omit<ImageViewerProps, 'open' | 'onOpenChange'>) {
  const [view, setView] = useState<View>(FIT)
  const stageRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const pointers = useRef(new Map<number, Point>())
  // início do gesto: vista, centro e distância entre os dedos
  const gesture = useRef<{ view: View; mid: Point; dist: number } | null>(null)
  const lastTap = useRef<{ at: number; p: Point } | null>(null)
  const moved = useRef(false)

  /** Ponto relativo ao centro da área da foto. */
  function local(clientX: number, clientY: number): Point {
    const r = stageRef.current?.getBoundingClientRect()
    if (!r) return { x: 0, y: 0 }
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 }
  }

  /** Não deixa a foto sair da tela: com zoom, a borda da foto não passa da borda da área. */
  function clamp(v: View): View {
    const s = Math.min(MAX, Math.max(MIN, v.s))
    const stage = stageRef.current
    const img = imgRef.current
    if (!stage || !img || s === 1) return { s, x: 0, y: 0 }
    const maxX = Math.max(0, (img.offsetWidth * s - stage.clientWidth) / 2)
    const maxY = Math.max(0, (img.offsetHeight * s - stage.clientHeight) / 2)
    return { s, x: Math.min(maxX, Math.max(-maxX, v.x)), y: Math.min(maxY, Math.max(-maxY, v.y)) }
  }

  /** Zoom para `s`, mantendo parado o ponto `p` da tela (ex.: onde está o dedo). */
  function zoomAt(from: View, s: number, p: Point, to: Point = p): View {
    const next = Math.min(MAX, Math.max(MIN, s))
    const qx = (p.x - from.x) / from.s
    const qy = (p.y - from.y) / from.s
    return clamp({ s: next, x: to.x - qx * next, y: to.y - qy * next })
  }

  const center = { x: 0, y: 0 }
  const zoomBy = (factor: number) => setView((v) => zoomAt(v, v.s * factor, center))

  function startGesture() {
    const pts = [...pointers.current.values()]
    if (pts.length === 0) {
      gesture.current = null
      return
    }
    const mid = pts.length === 1 ? pts[0] : { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
    const dist = pts.length === 1 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
    gesture.current = { view, mid, dist }
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    // segura o dedo/mouse mesmo se sair da área (ponteiro já solto não pode ser capturado)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // sem captura, o gesto continua igual dentro da área
    }
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY))
    if (pointers.current.size === 1) moved.current = false
    startGesture()
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY))
    const g = gesture.current
    if (!g) return
    const pts = [...pointers.current.values()]
    if (pts.length >= 2 && g.dist > 0) {
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      moved.current = true
      setView(zoomAt(g.view, (g.view.s * dist) / g.dist, g.mid, mid))
    } else if (pts.length === 1) {
      const dx = pts[0].x - g.mid.x
      const dy = pts[0].y - g.mid.y
      if (Math.hypot(dx, dy) > 6) moved.current = true
      if (g.view.s > 1) setView(clamp({ s: g.view.s, x: g.view.x + dx, y: g.view.y + dy }))
    }
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const p = pointers.current.get(e.pointerId)
    pointers.current.delete(e.pointerId)
    // toque (ou clique) duplo: aproxima onde tocou; com zoom, volta ao tamanho da tela
    if (p && pointers.current.size === 0 && !moved.current && e.type === 'pointerup') {
      const now = Date.now()
      const prev = lastTap.current
      if (prev && now - prev.at < 320 && Math.hypot(prev.p.x - p.x, prev.p.y - p.y) < 30) {
        lastTap.current = null
        setView((v) => (v.s > 1 ? FIT : zoomAt(v, DOUBLE, p)))
      } else {
        lastTap.current = { at: now, p }
      }
    }
    startGesture()
  }

  function onWheel(e: ReactWheelEvent<HTMLDivElement>) {
    const p = local(e.clientX, e.clientY)
    const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002))
    setView((v) => zoomAt(v, v.s * factor, p))
  }

  const btn =
    'flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-40'

  return (
    <>
      <div className="flex items-center gap-3 px-3 py-2 sm:px-4">
        <D.Title className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base">{title}</D.Title>
        <D.Description className="sr-only">{labels.hint}</D.Description>
        <D.Close aria-label={labels.close} className={btn}>
          <X className="size-5" aria-hidden />
        </D.Close>
      </div>

      <div
        ref={stageRef}
        className={cn('relative min-h-0 flex-1 touch-none overflow-hidden select-none', view.s > 1 ? 'cursor-grab' : 'cursor-zoom-in')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={(e) => {
          if (e.key === '+' || e.key === '=') zoomBy(STEP)
          else if (e.key === '-') zoomBy(1 / STEP)
          else if (e.key === '0') setView(FIT)
        }}
        tabIndex={0}
        role="img"
        aria-label={alt}
      >
        <div className="absolute inset-0 flex items-center justify-center p-2">
          <img
            ref={imgRef}
            src={src}
            alt=""
            draggable={false}
            className="max-h-full max-w-full object-contain will-change-transform"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={labels.zoomOut} className={btn} onClick={() => zoomBy(1 / STEP)} disabled={view.s <= MIN}>
            <Minus className="size-5" aria-hidden />
          </button>
          <span className="w-14 text-center text-sm font-semibold tabular-nums" aria-live="polite">
            {formatZoom(Math.round(view.s * 100))}
          </span>
          <button type="button" aria-label={labels.zoomIn} className={btn} onClick={() => zoomBy(STEP)} disabled={view.s >= MAX}>
            <Plus className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={labels.reset}
            title={labels.reset}
            className={btn}
            onClick={() => setView(FIT)}
            disabled={view.s === 1}
          >
            <Maximize2 className="size-5" aria-hidden />
          </button>
        </div>
        <p className="text-center text-xs text-white/70">{labels.hint}</p>
      </div>
    </>
  )
}
