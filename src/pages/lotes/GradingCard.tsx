import { useState, type RefObject } from 'react'
import { Card, CardHeader } from '../../components/ui/Card'
import { ScanField } from '../../components/ui/ScanField'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { findConferido } from '../../data/device-lookup'
import { gradingStatus, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

interface GradingCardProps {
  lote: Lote
  /** Quem pode editar bipa para gradear; os outros só veem o andamento. */
  editable: boolean
  /** Abre a janela de gradear o equipamento achado. */
  onOpen: (equipamentoId: string) => void
  /** Aviso depois de gradear (ex.: grade dada ao equipamento). */
  notice: string | null
  inputRef: RefObject<HTMLInputElement | null>
}

/** Etapa Testes + Grade: andamento e o campo para bipar o equipamento que vai ser gradeado. */
export function GradingCard({ lote, editable, onOpen, notice, inputRef }: GradingCardProps) {
  const { t, formatNumber } = useI18n()
  const g = t.grading
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()
  const status = gradingStatus(lote)

  function search() {
    const code = value.trim()
    if (!code) {
      setError(g.scanEmpty)
      return
    }
    const found = findConferido(lote.equipamentos, code)
    if (!found) {
      setError(fill(g.notFound, { value: code }))
      return
    }
    setError(undefined)
    setValue('')
    onOpen(found.id)
  }

  return (
    <Card>
      <CardHeader title={g.title} description={g.description} />
      <div className="flex flex-col gap-3 p-5">
        <div>
          <StatusBadge
            tone={status.done ? 'success' : 'info'}
            label={fill(g.progress, { done: formatNumber(status.graded), total: formatNumber(status.total) })}
          />
        </div>
        {editable && (
          <>
            <ScanField
              label={g.scanLabel}
              value={value}
              onValueChange={(v) => {
                setValue(v)
                setError(undefined)
              }}
              buttonLabel={g.scanButton}
              onSubmit={search}
              error={error}
              inputRef={inputRef}
            />
            <p className="min-h-5 text-sm text-success-ink" aria-live="polite">
              {notice}
            </p>
          </>
        )}
      </div>
    </Card>
  )
}
