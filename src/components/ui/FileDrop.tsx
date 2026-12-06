import { FileSpreadsheet, LoaderCircle, Upload } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './Button'

interface FileDropProps {
  /** Texto principal (ex.: "Importar planilha"). */
  label: string
  /** Como usar e o limite (ex.: "Arraste o .xlsx aqui ou clique para escolher. Até 2 MB."). */
  hint: string
  /** Tipos aceitos, como no <input type="file"> (ex.: ".xlsx"). */
  accept: string
  /** Um arquivo por vez. */
  onFile?: (file: File) => void
  /** Vários arquivos de uma vez (escolher ou arrastar vários). */
  onFiles?: (files: File[]) => void
  /** Lendo o arquivo: mostra o texto `busy` no lugar da dica. */
  busy?: string
  error?: string
  disabled?: boolean
}

/**
 * Área para importar um arquivo: clicar abre a escolha do arquivo, e dá para
 * arrastar e soltar. Funciona com teclado (Tab + Enter/Espaço).
 */
export function FileDrop({ label, hint, accept, onFile, onFiles, busy, error, disabled }: FileDropProps) {
  const id = useId()
  const [over, setOver] = useState(false)
  const off = disabled || Boolean(busy)
  const send = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? [])
    if (files.length === 0) return
    if (onFiles) onFiles(files)
    else onFile?.(files[0])
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        onDragOver={(e) => {
          if (off) return
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (!off) send(e.dataTransfer.files)
        }}
        className={cn(
          // relative: o campo de arquivo escondido fica dentro da área; sem isso, ao receber o foco
          // o navegador rolava a página inteira para achá-lo (faixa vazia embaixo do sistema)
          'relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
          'has-[:focus-visible]:border-primary has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary-soft',
          over ? 'border-primary bg-primary-soft' : error ? 'border-danger' : 'border-border-strong hover:bg-canvas',
          off && 'cursor-not-allowed opacity-60 hover:bg-transparent',
        )}
      >
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={!!onFiles}
          disabled={off}
          className="sr-only"
          onChange={(e) => {
            const files = e.target.files
            send(files)
            e.target.value = '' // permite escolher o mesmo arquivo de novo
          }}
        />
        <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
          {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Upload className="size-5" aria-hidden />}
        </span>
        <span className="text-sm font-semibold text-primary">{label}</span>
        <span className="text-xs text-subtle" aria-live="polite">
          {busy ?? hint}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      )}
    </div>
  )
}

interface FileCardProps {
  name: string
  /** Ícone do tipo de arquivo (padrão: planilha). */
  icon?: ReactNode
  /** Linha de detalhes (ex.: "12 KB · importada em 06/12/2026 10:30"). */
  meta: string
  /** Botões à direita (ex.: "Trocar planilha"). */
  actions?: ReactNode
}

/** Arquivo já importado: ícone, nome e detalhes. */
export function FileCard({ name, meta, actions, icon }: FileCardProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-canvas px-4 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
        {icon ?? <FileSpreadsheet className="size-5" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{name}</p>
        <p className="text-xs text-subtle">{meta}</p>
      </div>
      {actions}
    </div>
  )
}

interface FilePickButtonProps {
  accept: string
  onFile: (file: File) => void
  children: ReactNode
  icon?: ReactNode
  disabled?: boolean
}

/** Botão que abre a escolha de arquivo (ex.: "Trocar planilha" no FileCard). */
export function FilePickButton({ accept, onFile, children, icon, disabled }: FilePickButtonProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onFile(file)
        }}
      />
      <Button variant="secondary" size="sm" icon={icon} disabled={disabled} onClick={() => input.current?.click()}>
        {children}
      </Button>
    </>
  )
}
