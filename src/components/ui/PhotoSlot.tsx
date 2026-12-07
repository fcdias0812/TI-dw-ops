import { Camera, CircleCheck, LoaderCircle, RotateCcw } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './Button'

interface PhotoSlotProps {
  /** Número do espaço (1, 2, 3…): a ordem em que as fotos são tiradas. */
  number: number
  /** O que a foto tem que mostrar, em destaque (ex.: "BIOS: capacidade do SSD"). */
  title: string
  /** Passo a passo para chegar à tela da foto (opcional). */
  children?: ReactNode
  /** Endereço da foto já tirada (sem = espaço vazio). */
  src?: string
  photoAlt: string
  /** Tirou (ou escolheu) a foto. */
  onPick: (file: File) => void
  /** Texto do espaço vazio (ex.: "Toque para tirar a foto"). */
  takeText: string
  retakeText: string
  /** Selo da foto já tirada (ex.: "Foto tirada"). */
  doneText: string
  /** Salvando a foto: o espaço mostra o andamento e não deixa tirar outra. */
  busy?: boolean
  busyText?: string
  error?: string
  /** Só ver (sem tirar nem trocar). */
  readOnly?: boolean
}

/**
 * Espaço numerado para uma foto, com o que ela tem que mostrar em destaque (laranja,
 * para o técnico não esquecer). Tocar abre a câmera do próprio celular (a nativa,
 * na melhor resolução); no computador abre a escolha de arquivo.
 */
export function PhotoSlot({
  number,
  title,
  children,
  src,
  photoAlt,
  onPick,
  takeText,
  retakeText,
  doneText,
  busy,
  busyText,
  error,
  readOnly,
}: PhotoSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const open = () => inputRef.current?.click()

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 shadow-card sm:p-4">
      <div className="flex gap-3 rounded-lg border border-warning bg-warning-soft p-3 text-warning-ink">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning text-lg font-bold text-white">
          {number}
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 id={titleId} className="text-base leading-snug font-bold">
            <span className="sr-only">{number}. </span>
            {title}
          </h3>
          {children && <div className="flex flex-col gap-2 text-sm">{children}</div>}
        </div>
      </div>

      {src ? (
        <div className="flex flex-col gap-2">
          <div className="relative overflow-hidden rounded-lg border border-border bg-neutral-soft">
            <img src={src} alt={photoAlt} className="mx-auto max-h-72 w-full object-contain" />
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success-ink">
              <CircleCheck className="size-3.5" aria-hidden />
              {doneText}
            </span>
          </div>
          {!readOnly && (
            <Button
              variant="secondary"
              icon={busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
              onClick={open}
              disabled={busy}
              className="self-start"
            >
              {busy ? busyText : retakeText}
            </Button>
          )}
        </div>
      ) : (
        !readOnly && (
          <button
            type="button"
            onClick={open}
            disabled={busy}
            className={cn(
              'flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm font-semibold transition-colors',
              'focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none disabled:opacity-60',
              error ? 'border-danger text-danger-ink' : 'border-primary text-primary hover:bg-primary-soft',
            )}
          >
            {busy ? <LoaderCircle className="size-8 animate-spin" aria-hidden /> : <Camera className="size-8" aria-hidden />}
            {busy ? busyText : takeText}
          </button>
        )
      )}

      {error && (
        <p role="alert" className="text-sm text-danger-ink">
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        // câmera traseira do celular; no computador vira a escolha de arquivo
        capture="environment"
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          // limpa para poder escolher o mesmo arquivo de novo
          e.target.value = ''
          if (file) onPick(file)
        }}
      />
    </section>
  )
}
