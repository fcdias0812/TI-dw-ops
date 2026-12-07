import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { GRADES, type Grade } from '../../config/processing'
import {
  DESTINATION_NEEDS_NOTE,
  MAX_MANUAL_QUANTITY,
  MIN_ENTRY_DATE,
  STOCK_DESTINATIONS,
  STOCK_STATUS_TONE,
  type StockDestination,
} from '../../config/stock'
import { nameIn, useDevices } from '../../data/devices-context'
import { useEstoque, type StockActor, type StockError, type StockEvent, type StockItem } from '../../data/estoque-context'
import { useI18n } from '../../i18n/context'
import { isValidISODate, todayISO } from '../../lib/dates'
import { fill } from '../../lib/fill'
import { errorText, nameOf } from './stock-format'

/** Quem está fazendo a ação (para o histórico e a auditoria). */
function useActor(): StockActor {
  const { user } = useAuth()
  return { id: user?.id ?? '', name: user?.name ?? '' }
}

/** Rótulo de uma seleção, com asterisco quando obrigatória (mesmo jeito do Field). */
function SelectLabel({ children, required }: { children: string; required?: boolean }) {
  return (
    <span className="text-sm font-medium text-ink">
      {children}
      {required && <span className="ml-0.5 text-danger">*</span>}
    </span>
  )
}

/** Número inteiro digitado (ou null). */
const parseQty = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v.trim()) : null)

const NO_GRADE = '__none__'

/** Cadastrar ou corrigir uma entrada manual (ativo ou quantidade sem lote no sistema). */
export function ManualEntryDialog({ item, onDone }: { item?: StockItem; onDone: () => void }) {
  const { t, lang, formatNumber } = useI18n()
  const { types, typeName } = useDevices()
  const { addManual, updateManual } = useEstoque()
  const by = useActor()
  const s = t.stock
  const today = todayISO()

  // tipos ativos (na edição, o tipo atual continua valendo mesmo se ficou inativo)
  const typeOptions = types
    .filter((x) => x.active || x.id === item?.type)
    .map((x) => ({ value: x.id, label: nameIn(x.name, lang) || typeName(x.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, lang))

  const [entryDate, setEntryDate] = useState(item?.entryDate ?? today)
  const [lotCode, setLotCode] = useState(item?.lotCode ?? '')
  const [client, setClient] = useState(item?.client ?? '')
  const [type, setType] = useState(item?.type ?? typeOptions[0]?.value ?? '')
  const [brand, setBrand] = useState(item?.brand ?? '')
  const [model, setModel] = useState(item?.model ?? '')
  const [serial, setSerial] = useState(item?.serial ?? '')
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1))
  const [grade, setGrade] = useState<string>(item?.grade ?? NO_GRADE)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<StockError | null>(null)

  const withSerial = !!serial.trim()
  const qty = withSerial ? 1 : parseQty(quantity)
  const qtyOk = qty !== null && qty >= 1 && qty <= MAX_MANUAL_QUANTITY
  const dateOk = isValidISODate(entryDate) && entryDate >= MIN_ENTRY_DATE && entryDate <= today

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!type || !qtyOk || !dateOk || qty === null) return
    const input = {
      entryDate,
      lotCode,
      client,
      type,
      brand,
      model,
      serial,
      quantity: qty,
      grade: grade === NO_GRADE ? undefined : (grade as Grade),
    }
    const result = item ? updateManual(item.key, input, by) : addManual(input, by)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={item ? s.manualEditTitle : s.manualTitle} description={s.manualDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {typeOptions.length === 0 && <Alert tone="warning">{s.noTypes}</Alert>}
        {error && error !== 'serialTaken' && <Alert tone="danger">{errorText(t, error)}</Alert>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col items-start gap-1.5">
            <SelectLabel required>{s.type}</SelectLabel>
            <Select label={s.type} value={type} onChange={setType} options={typeOptions} className="h-10 w-full" />
          </div>
          <Field
            label={s.entryDate}
            type="date"
            min={MIN_ENTRY_DATE}
            max={today}
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            error={submitted && !dateOk ? s.dateInvalid : undefined}
            required
          />
          <Field label={s.brand} value={brand} onChange={(e) => setBrand(e.target.value)} />
          <Field label={s.model} value={model} onChange={(e) => setModel(e.target.value)} />
          <Field
            label={s.serial}
            hint={s.serialHint}
            value={serial}
            onChange={(e) => {
              setSerial(e.target.value)
              if (error === 'serialTaken') setError(null)
            }}
            error={error === 'serialTaken' ? s.errors.serialTaken : undefined}
          />
          <Field
            label={s.quantity}
            inputMode="numeric"
            value={withSerial ? '1' : quantity}
            disabled={withSerial}
            onChange={(e) => setQuantity(e.target.value)}
            error={submitted && !qtyOk ? fill(s.quantityInvalid, { max: formatNumber(MAX_MANUAL_QUANTITY) }) : undefined}
            required
          />
          <Field label={s.lotCode} value={lotCode} onChange={(e) => setLotCode(e.target.value)} />
          <Field label={s.client} value={client} onChange={(e) => setClient(e.target.value)} />
          <div className="flex flex-col items-start gap-1.5">
            <SelectLabel>{s.grade}</SelectLabel>
            <Select
              label={s.grade}
              value={grade}
              onChange={setGrade}
              options={[{ value: NO_GRADE, label: s.noGrade }, ...GRADES.map((g) => ({ value: g, label: g }))]}
              className="h-10 w-full"
            />
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit" disabled={typeOptions.length === 0}>
            {item ? s.save : s.create}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

const NO_PALLET = '__none__'

/** Pôr o item num pallet, trocar de pallet ou tirar do pallet. */
export function MoveDialog({ item, onDone }: { item: StockItem; onDone: () => void }) {
  const { t, lang } = useI18n()
  const { typeName } = useDevices()
  const { pallets, move, createPallet } = useEstoque()
  const by = useActor()
  const s = t.stock
  const [palletId, setPalletId] = useState(item.palletId ?? NO_PALLET)
  const [created, setCreated] = useState<string | null>(null)
  const [error, setError] = useState<StockError | null>(null)
  const options = [
    { value: NO_PALLET, label: s.noPallet },
    ...[...pallets].sort((a, b) => b.code.localeCompare(a.code, lang, { numeric: true })).map((p) => ({ value: p.id, label: p.code })),
  ]

  function newPallet() {
    const r = createPallet(by)
    if (r.ok) {
      setPalletId(r.value.id)
      setCreated(r.value.code)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const r = move([item.key], palletId === NO_PALLET ? null : palletId, by)
    if (!r.ok) {
      setError(r.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={s.moveTitle} description={fill(s.moveDescription, { item: nameOf(item, typeName) })} closeLabel={t.versions.close} size="confirm">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="danger">{errorText(t, error)}</Alert>}
        <div className="flex flex-col items-start gap-1.5">
          <SelectLabel>{s.pallet}</SelectLabel>
          <Select label={s.pallet} value={palletId} onChange={setPalletId} options={options} className="h-10 w-full" />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Button variant="secondary" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={newPallet}>
            {s.newPallet}
          </Button>
          {created && (
            <p className="text-sm text-muted" role="status">
              {fill(s.palletCreated, { code: created })}
            </p>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{s.moveConfirm}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

/** Campo de quantidade das ações (só aparece quando o item tem mais de uma unidade). */
function QuantityField({ label, total, value, onChange, error }: { label: string; total: number; value: string; onChange: (v: string) => void; error?: string }) {
  const { t, formatNumber } = useI18n()
  return (
    <Field
      label={label}
      inputMode="numeric"
      hint={fill(t.stock.quantityOf, { total: formatNumber(total) })}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      required
      autoFocus
    />
  )
}

/** Reservar o item (ou parte da quantidade). */
export function ReserveDialog({ item, onDone }: { item: StockItem; onDone: () => void }) {
  const { t } = useI18n()
  const { typeName } = useDevices()
  const { reserve } = useEstoque()
  const by = useActor()
  const s = t.stock
  const [quantity, setQuantity] = useState(String(item.quantity))
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<StockError | null>(null)
  const qty = item.quantity > 1 ? parseQty(quantity) : 1
  const qtyOk = qty !== null && qty >= 1 && qty <= item.quantity

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!qtyOk || qty === null) return
    const r = reserve(item.key, qty, note, by)
    if (!r.ok) {
      setError(r.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={s.reserveTitle} description={fill(s.reserveDescription, { item: nameOf(item, typeName) })} closeLabel={t.versions.close} size="confirm">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="danger">{errorText(t, error)}</Alert>}
        {item.quantity > 1 && (
          <QuantityField
            label={s.reserveQuantity}
            total={item.quantity}
            value={quantity}
            onChange={setQuantity}
            error={submitted && !qtyOk ? s.errors.quantity : undefined}
          />
        )}
        <Field label={s.note} hint={s.reserveNoteHint} value={note} onChange={(e) => setNote(e.target.value)} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{s.reserveConfirm}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

/** Cancelar a reserva: o item volta a ficar disponível. */
export function UnreserveDialog({ item, onDone }: { item: StockItem; onDone: () => void }) {
  const { t } = useI18n()
  const { typeName } = useDevices()
  const { unreserve } = useEstoque()
  const by = useActor()
  const s = t.stock
  const [error, setError] = useState<StockError | null>(null)

  function confirm() {
    const r = unreserve(item.key, by)
    if (!r.ok) {
      setError(r.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={s.unreserveTitle} description={fill(s.unreserveDescription, { item: nameOf(item, typeName) })} closeLabel={t.versions.close} size="confirm">
      {error && <Alert tone="danger">{errorText(t, error)}</Alert>}
      {item.note && <p className="text-sm text-muted">{`${s.note}: ${item.note}`}</p>}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{s.keep}</Button>
        </DialogClose>
        <Button onClick={confirm}>{s.unreserveConfirm}</Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Dar saída do estoque (com o destino). Não tem volta. */
export function ExitDialog({ item, onDone }: { item: StockItem; onDone: () => void }) {
  const { t } = useI18n()
  const { typeName } = useDevices()
  const { exit } = useEstoque()
  const by = useActor()
  const s = t.stock
  const [quantity, setQuantity] = useState(String(item.quantity))
  const [destination, setDestination] = useState<StockDestination>(STOCK_DESTINATIONS[0])
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<StockError | null>(null)
  const qty = item.quantity > 1 ? parseQty(quantity) : 1
  const qtyOk = qty !== null && qty >= 1 && qty <= item.quantity
  const needsNote = DESTINATION_NEEDS_NOTE.includes(destination)
  const noteOk = !needsNote || !!note.trim()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (!qtyOk || !noteOk || qty === null) return
    const r = exit(item.key, qty, destination, note, by)
    if (!r.ok) {
      setError(r.error)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={s.exitTitle} description={fill(s.exitDescription, { item: nameOf(item, typeName) })} closeLabel={t.versions.close} size="confirm">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="danger">{errorText(t, error)}</Alert>}
        {item.quantity > 1 && (
          <QuantityField
            label={s.exitQuantity}
            total={item.quantity}
            value={quantity}
            onChange={setQuantity}
            error={submitted && !qtyOk ? s.errors.quantity : undefined}
          />
        )}
        <div className="flex flex-col items-start gap-1.5">
          <SelectLabel required>{s.destination}</SelectLabel>
          <Select
            label={s.destination}
            value={destination}
            onChange={setDestination}
            options={STOCK_DESTINATIONS.map((d) => ({ value: d, label: s.destinations[d] }))}
            className="h-10 w-full"
          />
        </div>
        <Field
          label={s.note}
          hint={s.exitNoteHint}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={submitted && !noteOk ? s.noteRequired : undefined}
          required={needsNote}
        />
        <Alert tone="warning">{s.exitWarning}</Alert>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit" variant="danger">
            {s.exitConfirm}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

/** Histórico do item: da entrada no estoque até agora, do mais novo para o mais antigo. */
export function HistoryDialog({ item }: { item: StockItem }) {
  const { t, formatDateTime, formatNumber } = useI18n()
  const { typeName } = useDevices()
  const { pallets } = useEstoque()
  const s = t.stock
  const codeOf = (id?: string | null) => (id ? (pallets.find((p) => p.id === id)?.code ?? '—') : s.noPallet)

  function what(e: StockEvent) {
    let text: string
    switch (e.kind) {
      case 'entry':
        text = item.source === 'lote' ? fill(s.events.entryLote, { code: item.lotCode }) : s.events.entry
        break
      case 'move':
        text = fill(s.events.move, { from: codeOf(e.from), to: codeOf(e.to) })
        break
      case 'exit':
        text = fill(s.events.exit, { destination: e.destination ? s.destinations[e.destination] : '—' })
        break
      default:
        text = s.events[e.kind]
    }
    // quantidade: só em item sem serial (com serial é sempre 1)
    const extra = [e.quantity !== undefined && !item.serial ? fill(s.eventQuantity, { n: formatNumber(e.quantity) }) : '', e.note ?? '']
    return { text, extra: extra.filter(Boolean).join(' · ') }
  }

  const rows = [...item.history].map((e, i) => ({ e, i })).reverse()
  const columns: Column<{ e: StockEvent; i: number }>[] = [
    { key: 'when', header: t.audit.colWhen, kind: 'date', render: ({ e }) => formatDateTime(new Date(e.at)) },
    { key: 'who', header: t.audit.colWho, kind: 'text', render: ({ e }) => <span className="whitespace-nowrap">{e.by.name || s.system}</span> },
    {
      key: 'what',
      header: t.audit.colAction,
      kind: 'text',
      render: ({ e }) => {
        const w = what(e)
        return (
          <span className="block min-w-48">
            {w.text}
            {w.extra && <span className="block text-xs text-subtle">{w.extra}</span>}
          </span>
        )
      },
    },
  ]

  return (
    <DialogContent
      title={s.historyTitle}
      description={fill(s.historyDescription, { item: nameOf(item, typeName), status: s.statuses[item.status] })}
      closeLabel={t.versions.close}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={STOCK_STATUS_TONE[item.status]} label={s.statuses[item.status]} />
          {item.status === 'saiu' && item.destination && <span className="text-sm text-muted">{s.destinations[item.destination]}</span>}
        </div>
        <Table columns={columns} rows={rows} rowKey={(r) => String(r.i)} />
      </div>
    </DialogContent>
  )
}
