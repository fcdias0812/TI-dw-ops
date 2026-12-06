import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { YesNoSwitch } from '../../components/ui/YesNoSwitch'
import {
  DEVICE_CATEGORIES,
  DEVICE_SPECS,
  REQUIRED_FIELDS,
  visibleChecks,
  type DeviceCategory,
  type DeviceCheck,
  type DeviceField,
} from '../../config/devices'
import { flagOf } from '../../data/device-lookup'
import { useLotes, type Lote, type LoteError, type LoteSheetRow } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'

export interface ScanResult {
  category: DeviceCategory
  /** O que foi digitado/bipado. */
  value: string
  /** Linha da lista do cliente achada pelo serial (ou IMEI). */
  row?: LoteSheetRow
}

interface EquipamentoDialogProps {
  lote: Lote
  scan: ScanResult
  onSaved: (serial: string) => void
}

/** Informações iniciais: da lista do cliente, quando achou; senão só o que foi bipado. */
function initialInfo(scan: ScanResult): Partial<Record<DeviceField, string>> {
  const { row } = scan
  if (!row) return { serial: scan.value.trim() }
  return {
    serial: row.serial ?? '',
    imei: row.imei ?? '',
    patrimonio: row.patrimonio ?? '',
    marca: row.marca ?? '',
    modelo: row.modelo ?? '',
    // em "Outros", o tipo escrito na planilha já diz o que é
    oQueE: scan.category === 'outros' ? row.type : '',
  }
}

/** Janela do equipamento bipado: dados já preenchidos pela lista do cliente, para conferir e salvar. */
export function EquipamentoDialog({ lote, scan, onSaved }: EquipamentoDialogProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { addEquipamento } = useLotes()
  const l = t.lotes
  const d = t.devices

  const [category, setCategory] = useState<DeviceCategory>(scan.category)
  const [info, setInfo] = useState(() => initialInfo(scan))
  const [checks, setChecks] = useState<Partial<Record<DeviceCheck, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<LoteError | null>(null)

  const spec = DEVICE_SPECS[category]
  const flag = flagOf(lote.spreadsheet, scan.row)
  const missing = (field: DeviceField) => REQUIRED_FIELDS.includes(field) && !info[field]?.trim()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!user || spec.fields.some(missing)) return
    const result = addEquipamento(lote.id, { category, info, checks }, { id: user.id, name: user.name })
    if (!result.ok) {
      setError(result.error)
      return
    }
    onSaved(result.value.info.serial ?? '')
  }

  const notice = !lote.spreadsheet ? (
    <Alert tone="info">{l.deviceNoSheet}</Alert>
  ) : flag === 'esperado' ? (
    <Alert tone="success">{fill(l.deviceFound, { type: scan.row?.type || l.emptyType })}</Alert>
  ) : flag === 'foraRecebimento' ? (
    <Alert tone="warning">{fill(l.deviceOutOfReceipt, { type: scan.row?.type || l.emptyType })}</Alert>
  ) : (
    <Alert tone="warning">{l.deviceNotFound}</Alert>
  )

  const checkList = visibleChecks(category, checks)

  return (
    <DialogContent title={l.deviceTitle} description={l.deviceDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        {notice}

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink" aria-hidden>
            {d.category}
            <span className="ml-0.5 text-danger">*</span>
          </span>
          <Select
            label={d.category}
            value={category}
            onChange={setCategory}
            options={DEVICE_CATEGORIES.map((c) => ({ value: c, label: d.categories[c] }))}
            className="h-10 w-full sm:max-w-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {spec.fields.map((field) => (
            <Field
              key={field}
              label={d.fields[field]}
              value={info[field] ?? ''}
              onChange={(e) => {
                const v = e.target.value
                setInfo((prev) => ({ ...prev, [field]: v }))
                if (error === 'duplicateDevice') setError(null)
              }}
              required={REQUIRED_FIELDS.includes(field)}
              error={submitted && missing(field) ? l.required : undefined}
              className={field === 'oQueE' ? 'sm:col-span-2' : undefined}
              autoComplete="off"
              spellCheck={false}
            />
          ))}
        </div>

        {checkList.length > 0 && (
          <fieldset className="flex flex-col border-t border-border pt-3">
            <legend className="sr-only">{l.checksTitle}</legend>
            <p className="mb-1 text-sm font-semibold text-ink" aria-hidden>
              {l.checksTitle}
            </p>
            <div className="flex flex-col divide-y divide-border">
              {checkList.map((c) => (
                <YesNoSwitch
                  key={c}
                  label={d.checks[c]}
                  checked={checks[c] === true}
                  onChange={(on) => setChecks((prev) => ({ ...prev, [c]: on }))}
                />
              ))}
            </div>
          </fieldset>
        )}

        {error === 'duplicateDevice' && <Alert tone="danger">{l.duplicateOnSave}</Alert>}
        {error === 'storageFull' && <Alert tone="danger">{l.storageFull}</Alert>}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{l.saveDevice}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
