import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DetailList, type DetailItem } from '../../components/ui/DetailList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { GradePicker } from '../../components/ui/GradePicker'
import { ScanField } from '../../components/ui/ScanField'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { FLAG_TONE } from '../../config/devices'
import { GRADES, type Grade } from '../../config/processing'
import { findConferido } from '../../data/device-lookup'
import { blocksOf, missingComponentsOf, nameIn, useDevices } from '../../data/devices-context'
import { useLotes, type Equipamento, type Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { GradeHelp } from './GradeHelp'

/** Leva o cursor à grade marcada (ou à primeira). */
function focusGradePicker(root: HTMLElement | null) {
  const item =
    root?.querySelector<HTMLElement>('[role="radio"][data-state="checked"]') ?? root?.querySelector<HTMLElement>('[role="radio"]')
  item?.focus()
}

interface GradeDialogProps {
  lote: Lote
  equipamento: Equipamento
  clientName: string
  /** Fecha a janela (depois de confirmar: com o aviso do que foi salvo). */
  onClose: (saved?: string) => void
  /** Confirmou este e bipou o próximo: abre o equipamento seguinte. */
  onNext: (equipamentoId: string, saved: string) => void
}

/**
 * Janela de gradear: à esquerda, as informações do equipamento (e, quando houver,
 * o que vier do relatório da ferramenta de testes); à direita, a grade e o campo
 * para bipar o próximo. Teclas: 1 a 6 escolhem a grade; Enter no "Próximo" vazio
 * confirma e fecha; bipar o próximo confirma este e abre o seguinte; Esc fecha sem confirmar.
 */
export function GradeDialog({ lote, equipamento, clientName, onClose, onNext }: GradeDialogProps) {
  const { t, lang, formatDateTime } = useI18n()
  const { user } = useAuth()
  const { setGrade } = useLotes()
  const { questions, typeName } = useDevices()
  const g = t.grading
  const l = t.lotes
  const d = t.devices
  const [grade, setChosen] = useState<Grade | undefined>(equipamento.grade)
  const [gradeError, setGradeError] = useState<string>()
  const [next, setNext] = useState('')
  const [nextError, setNextError] = useState<string>()
  const [saveError, setSaveError] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLInputElement>(null)
  const serial = equipamento.info.serial ?? equipamento.info.imei ?? '—'

  // ao abrir, o cursor vai para a grade (a janela leva antes para o primeiro campo)
  useEffect(() => {
    const id = window.setTimeout(() => focusGradePicker(pickerRef.current), 0)
    return () => window.clearTimeout(id)
  }, [])

  function choose(value: Grade) {
    setChosen(value)
    setGradeError(undefined)
    // escolheu: pronto para bipar o próximo
    window.setTimeout(() => nextRef.current?.focus(), 0)
  }

  /** Salva a grade; sem grade, avisa e volta o cursor para ela. Devolve o aviso do que foi salvo. */
  function save(): string | null {
    if (!grade) {
      setGradeError(g.chooseFirst)
      focusGradePicker(pickerRef.current)
      return null
    }
    if (!user) return null
    const result = setGrade(lote.id, equipamento.id, grade, { id: user.id, name: user.name })
    if (!result.ok) {
      setSaveError(true)
      return null
    }
    return fill(g.saved, { grade, serial })
  }

  function confirmAndClose() {
    const saved = save()
    if (saved) onClose(saved)
  }

  function submitNext() {
    const code = next.trim()
    if (!code) {
      confirmAndClose()
      return
    }
    const target = findConferido(lote.equipamentos, code)
    if (!target) {
      setNextError(fill(g.notFound, { value: code }))
      return
    }
    const saved = save()
    if (!saved) return
    if (target.id === equipamento.id) {
      setNext('')
      return
    }
    onNext(target.id, saved)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement
    if (e.ctrlKey || e.metaKey || e.altKey || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return
    const picked = GRADES[Number(e.key) - 1]
    if (picked && e.key.length === 1) {
      e.preventDefault()
      choose(picked)
      return
    }
    // Enter numa opção da grade confirma e fecha (como Enter vazio no Próximo)
    if (e.key === 'Enter' && target.getAttribute('role') === 'radio') {
      e.preventDefault()
      confirmAndClose()
      return
    }
    // leitor bipando fora do campo: o código vai para o Próximo
    if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) nextRef.current?.focus()
  }

  // informações do equipamento (o relatório da ferramenta de testes entra aqui quando chegar)
  const blocks = blocksOf(questions, equipamento.checks)
  const missing = missingComponentsOf(questions, equipamento.checks)
  const info: DetailItem[] = [
    { label: d.category, value: typeName(equipamento.category) },
    ...(['serial', 'imei', 'patrimonio', 'marca', 'modelo', 'oQueE'] as const)
      .filter((f) => equipamento.info[f])
      .map((f) => ({ label: d.fields[f], value: equipamento.info[f] })),
    ...(equipamento.flag
      ? [{ label: l.colSituation, value: <StatusBadge tone={FLAG_TONE[equipamento.flag]} label={d.flags[equipamento.flag]} /> }]
      : []),
    {
      label: l.colBlocks,
      value:
        blocks.length === 0 ? (
          l.noBlocks
        ) : (
          <span className="flex flex-wrap gap-1">
            {blocks.map((q) => (
              <StatusBadge key={q.id} tone="warning" label={nameIn(q.block, lang) || q.id} />
            ))}
          </span>
        ),
    },
    {
      label: l.colComponents,
      value:
        missing.length === 0 ? (
          l.noMissingComponents
        ) : (
          <span className="flex flex-wrap gap-1">
            {missing.map((q) => (
              <StatusBadge key={q.id} tone="warning" label={fill(l.missingComponent, { name: nameIn(q.component, lang) || q.id })} />
            ))}
          </span>
        ),
    },
    { label: g.report, value: <span className="font-normal text-subtle">{g.reportPending}</span> },
  ]

  return (
    <DialogContent
      title={serial}
      description={fill(g.dialogDescription, { code: lote.code, client: clientName })}
      closeLabel={t.versions.close}
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_17rem]" onKeyDown={handleKeyDown}>
        <DetailList items={info} />
        <div className="flex flex-col gap-4 md:border-l md:border-border md:pl-6">
          <div className="flex flex-col gap-2">
            <div className="-my-1.5 flex items-center gap-1">
              <p className="text-sm font-medium text-ink">{g.choose}</p>
              <GradeHelp />
            </div>
            <GradePicker ref={pickerRef} label={g.gradeLabel} options={GRADES} value={grade} onChange={choose} error={gradeError} />
            {equipamento.gradedBy && equipamento.gradedAt && (
              <p className="text-xs text-subtle">
                {fill(g.gradedBy, { name: equipamento.gradedBy.name, date: formatDateTime(new Date(equipamento.gradedAt)) })}
              </p>
            )}
          </div>
          <ScanField
            label={g.next}
            placeholder={g.nextPlaceholder}
            value={next}
            onValueChange={(v) => {
              setNext(v)
              setNextError(undefined)
            }}
            onSubmit={submitNext}
            error={nextError}
            inputRef={nextRef}
          />
          <p className="text-xs text-subtle">{g.keysHint}</p>
        </div>
      </div>
      {saveError && (
        <Alert tone="danger" className="mt-4">
          {l.stageError}
        </Alert>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
        <Button onClick={confirmAndClose}>{g.confirm}</Button>
      </DialogFooter>
    </DialogContent>
  )
}
