import { useMemo, type ReactNode } from 'react'
import { MAX_MANUAL_QUANTITY, MIN_ENTRY_DATE, palletCode, palletNumber, type StockDestination, type StockStatus } from '../config/stock'
import { todayISO } from '../lib/dates'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import { useClientes } from './clientes-context'
import { normCode } from './device-lookup'
import { useDevices } from './devices-context'
import {
  EstoqueContext,
  goesToStock,
  itemLabel,
  loteItemKey,
  stockEntryOf,
  type EstoqueValue,
  type ManualEntryInput,
  type Pallet,
  type StockActor,
  type StockEvent,
  type StockItem,
  type StockRecord,
} from './estoque-context'
import { useLotes } from './lotes-context'
import { useCollection } from './server-store'

const NO_RECORDS: StockRecord[] = []
const NO_PALLETS: Pallet[] = []

const text = (v: string): AuditValue => ({ t: 'text', v })
const statusValue = (v: StockStatus, destination?: StockDestination): AuditValue => ({ t: 'stockStatus', v, destination })
const actor = (by: StockActor): StockActor => ({ id: by.id, name: by.name })

/** Entrada manual válida? (a tela já confere campo a campo; aqui é a última barreira). */
function validManual(input: ManualEntryInput) {
  const q = input.quantity
  return (
    !!input.type &&
    Number.isInteger(q) &&
    q >= 1 &&
    q <= MAX_MANUAL_QUANTITY &&
    (!input.serial.trim() || q === 1) &&
    input.entryDate >= MIN_ENTRY_DATE &&
    input.entryDate <= todayISO()
  )
}

/**
 * Estoque (Operação › Estoque) guardado no servidor: os pallets e o que muda em cada item.
 * Os equipamentos dos lotes (menos notebook e MacBook) entram sozinhos quando o lote passa de
 * Testes + Grade; as entradas manuais são ativos ou quantidades sem lote no sistema.
 * Toda mudança vai para a auditoria.
 */
export function EstoqueProvider({ children }: { children: ReactNode }) {
  const { record } = useAudit()
  const { lotes } = useLotes()
  const { clientes } = useClientes()
  const { typeName } = useDevices()
  const [records, setRecords] = useCollection<StockRecord>('stockItems', NO_RECORDS)
  const [pallets, setPallets] = useCollection<Pallet>('pallets', NO_PALLETS)

  const items = useMemo(() => {
    const byId = new Map(records.map((r) => [r.id, r]))
    const list: StockItem[] = []
    for (const lote of lotes) {
      const entry = stockEntryOf(lote)
      if (!entry) continue
      const client = clientes.find((c) => c.id === lote.clienteId)?.name ?? ''
      for (const e of lote.equipamentos ?? []) {
        if (!goesToStock(e.category)) continue
        const key = loteItemKey(lote.id, e.id)
        const r = byId.get(key)
        list.push({
          key,
          source: 'lote',
          loteId: lote.id,
          equipId: e.id,
          lotCode: lote.code,
          client,
          type: e.category,
          brand: e.info.marca ?? '',
          model: e.info.modelo ?? '',
          serial: e.info.serial ?? e.info.imei ?? e.info.patrimonio ?? '',
          grade: e.grade,
          quantity: 1,
          entryDate: todayISO(new Date(entry.from)),
          enteredAt: entry.from,
          palletId: r?.palletId,
          status: r?.status ?? 'estoque',
          destination: r?.destination,
          note: r?.note,
          exitAt: r?.exitAt,
          history: [{ kind: 'entry', at: entry.from, by: { id: entry.byId ?? '', name: entry.byName ?? '' } }, ...(r?.history ?? [])],
        })
      }
    }
    for (const r of records) {
      if (r.source !== 'manual') continue
      list.push({
        key: r.id,
        source: 'manual',
        lotCode: r.lotCode ?? '',
        client: r.client ?? '',
        type: r.type ?? '',
        brand: r.brand ?? '',
        model: r.model ?? '',
        serial: r.serial ?? '',
        grade: r.grade,
        quantity: r.quantity ?? 1,
        entryDate: r.entryDate ?? todayISO(new Date(r.createdAt)),
        palletId: r.palletId,
        status: r.status,
        destination: r.destination,
        note: r.note,
        exitAt: r.exitAt,
        history: r.history,
      })
    }
    return list
  }, [records, lotes, clientes])

  const value = useMemo<EstoqueValue>(() => {
    const find = (key: string) => items.find((i) => i.key === key)
    const codeOf = (palletId?: string | null) => (palletId ? (pallets.find((p) => p.id === palletId)?.code ?? '') : '')
    const label = (i: Pick<StockItem, 'serial' | 'brand' | 'model' | 'type'>) => itemLabel(i, typeName(i.type))
    const palletValue = (palletId?: string | null): AuditValue | undefined => (palletId ? text(codeOf(palletId)) : undefined)

    /** Registro do item (equipamento de lote sem registro ainda: começa agora). */
    const recordOf = (item: StockItem): StockRecord =>
      records.find((r) => r.id === item.key) ?? {
        id: item.key,
        source: 'lote',
        loteId: item.loteId,
        equipId: item.equipId,
        status: 'estoque',
        history: [],
        createdAt: new Date().toISOString(),
      }

    /** Grava vários registros de uma vez (novos ou alterados). */
    const save = (changed: StockRecord[]) =>
      setRecords((prev) => {
        const ids = new Set(changed.map((r) => r.id))
        const kept = prev.map((r) => (ids.has(r.id) ? changed.find((c) => c.id === r.id)! : r))
        const added = changed.filter((c) => !prev.some((r) => r.id === c.id))
        return [...kept, ...added]
      })

    /**
     * Parte de uma quantidade muda de situação: o registro fica com o resto e um registro novo
     * leva a parte (com o mesmo histórico até aqui). Quantidade inteira = o próprio registro muda.
     */
    function split(item: StockItem, quantity: number, change: (r: StockRecord) => StockRecord) {
      const base = recordOf(item)
      if (quantity >= item.quantity) return [change(base)]
      const rest: StockRecord = { ...base, quantity: item.quantity - quantity }
      const part = change({ ...base, id: crypto.randomUUID(), quantity, createdAt: new Date().toISOString() })
      return [rest, part]
    }

    const serialTaken = (serial: string, exceptKey?: string) => {
      const s = normCode(serial)
      return !!s && items.some((i) => i.key !== exceptKey && i.status !== 'saiu' && normCode(i.serial) === s)
    }

    const manualFields = (input: ManualEntryInput) => ({
      entryDate: input.entryDate,
      lotCode: input.lotCode.trim() || undefined,
      client: input.client.trim() || undefined,
      type: input.type,
      brand: input.brand.trim() || undefined,
      model: input.model.trim() || undefined,
      serial: input.serial.trim() || undefined,
      quantity: input.quantity,
      grade: input.grade,
    })

    const deviceValue = (id: string): AuditValue => ({ t: 'device', v: id })
    const manualChanges = (before: Partial<StockRecord> | null, after: Partial<StockRecord>): AuditChange[] => {
      const out: AuditChange[] = []
      const add = (field: AuditChange['field'], a: AuditValue | undefined, b: AuditValue | undefined, same: boolean) => {
        if (same || (!a && !b)) return
        out.push({ field, before: a, after: b })
      }
      const tv = (v?: string) => (v ? text(v) : undefined)
      add('entryDate', before?.entryDate ? { t: 'date', v: before.entryDate } : undefined, after.entryDate ? { t: 'date', v: after.entryDate } : undefined, before?.entryDate === after.entryDate)
      add('code', tv(before?.lotCode), tv(after.lotCode), before?.lotCode === after.lotCode)
      add('client', tv(before?.client), tv(after.client), before?.client === after.client)
      add('deviceCategory', before?.type ? deviceValue(before.type) : undefined, after.type ? deviceValue(after.type) : undefined, before?.type === after.type)
      add('marca', tv(before?.brand), tv(after.brand), before?.brand === after.brand)
      add('modelo', tv(before?.model), tv(after.model), before?.model === after.model)
      add('serial', tv(before?.serial), tv(after.serial), before?.serial === after.serial)
      add('quantity', before?.quantity ? { t: 'number', v: before.quantity } : undefined, after.quantity ? { t: 'number', v: after.quantity } : undefined, before?.quantity === after.quantity)
      add('grade', tv(before?.grade), tv(after.grade), before?.grade === after.grade)
      return out
    }

    return {
      items,
      pallets,

      createPallet(by) {
        const next = Math.max(0, ...pallets.map((p) => palletNumber(p.code))) + 1
        const pallet: Pallet = { id: crypto.randomUUID(), code: palletCode(next), createdAt: new Date().toISOString(), createdBy: actor(by) }
        setPallets((prev) => [...prev, pallet])
        record({ where: 'estoque', action: 'palletCreate', target: pallet.code, changes: [{ field: 'code', after: text(pallet.code) }] })
        return { ok: true, value: pallet }
      },

      addManual(input, by) {
        if (!validManual(input)) return { ok: false, error: 'invalid' }
        if (serialTaken(input.serial)) return { ok: false, error: 'serialTaken' }
        const now = new Date().toISOString()
        const fields = manualFields(input)
        const rec: StockRecord = {
          id: crypto.randomUUID(),
          source: 'manual',
          ...fields,
          status: 'estoque',
          history: [{ kind: 'entry', at: now, by: actor(by) }],
          createdAt: now,
        }
        save([rec])
        record({
          where: 'estoque',
          action: 'stockEntryCreate',
          target: itemLabel({ serial: rec.serial ?? '', brand: rec.brand ?? '', model: rec.model ?? '' }, typeName(rec.type ?? '')),
          changes: manualChanges(null, rec),
        })
        const item: StockItem = {
          key: rec.id,
          source: 'manual',
          lotCode: rec.lotCode ?? '',
          client: rec.client ?? '',
          type: input.type,
          brand: rec.brand ?? '',
          model: rec.model ?? '',
          serial: rec.serial ?? '',
          grade: rec.grade,
          quantity: input.quantity,
          entryDate: input.entryDate,
          status: 'estoque',
          history: rec.history,
        }
        return { ok: true, value: item }
      },

      updateManual(key, input, by) {
        const current = records.find((r) => r.id === key && r.source === 'manual')
        if (!current) return { ok: false, error: 'notFound' }
        if (current.status !== 'estoque') return { ok: false, error: 'status' }
        if (!validManual(input)) return { ok: false, error: 'invalid' }
        if (serialTaken(input.serial, key)) return { ok: false, error: 'serialTaken' }
        const fields = manualFields(input)
        const changes = manualChanges(current, fields)
        if (changes.length === 0) return { ok: true, value: undefined }
        save([{ ...current, ...fields, history: [...current.history, { kind: 'edit', at: new Date().toISOString(), by: actor(by) }] }])
        record({
          where: 'estoque',
          action: 'stockEntryUpdate',
          target: itemLabel({ serial: current.serial ?? '', brand: current.brand ?? '', model: current.model ?? '' }, typeName(current.type ?? '')),
          changes,
        })
        return { ok: true, value: undefined }
      },

      move(keys, palletId, by) {
        if (palletId && !pallets.some((p) => p.id === palletId)) return { ok: false, error: 'notFound' }
        const now = new Date().toISOString()
        const changed: StockRecord[] = []
        for (const key of keys) {
          const item = find(key)
          if (!item || item.status === 'saiu' || (item.palletId ?? null) === palletId) continue
          const base = recordOf(item)
          const event: StockEvent = { kind: 'move', at: now, by: actor(by), from: item.palletId ?? null, to: palletId }
          changed.push({ ...base, palletId: palletId ?? undefined, history: [...base.history, event] })
          record({
            where: 'estoque',
            action: 'stockMove',
            target: label(item),
            changes: [{ field: 'pallet', before: palletValue(item.palletId), after: palletValue(palletId) }],
          })
        }
        if (changed.length > 0) save(changed)
        return { ok: true, value: changed.length }
      },

      reserve(key, quantity, note, by) {
        const item = find(key)
        if (!item) return { ok: false, error: 'notFound' }
        if (item.status !== 'estoque') return { ok: false, error: 'status' }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.quantity) return { ok: false, error: 'quantity' }
        const event: StockEvent = { kind: 'reserve', at: new Date().toISOString(), by: actor(by), note: note.trim() || undefined, quantity }
        save(split(item, quantity, (r) => ({ ...r, status: 'reservado', note: event.note, history: [...r.history, event] })))
        const changes: AuditChange[] = [{ field: 'stockStatus', before: statusValue('estoque'), after: statusValue('reservado') }]
        if (item.quantity > 1) changes.push({ field: 'quantity', after: { t: 'number', v: quantity } })
        if (event.note) changes.push({ field: 'note', after: text(event.note) })
        record({ where: 'estoque', action: 'stockReserve', target: label(item), changes })
        return { ok: true, value: undefined }
      },

      unreserve(key, by) {
        const item = find(key)
        if (!item) return { ok: false, error: 'notFound' }
        if (item.status !== 'reservado') return { ok: false, error: 'status' }
        const base = recordOf(item)
        const event: StockEvent = { kind: 'unreserve', at: new Date().toISOString(), by: actor(by), quantity: item.quantity }
        save([{ ...base, status: 'estoque', note: undefined, history: [...base.history, event] }])
        record({
          where: 'estoque',
          action: 'stockUnreserve',
          target: label(item),
          changes: [{ field: 'stockStatus', before: statusValue('reservado'), after: statusValue('estoque') }],
        })
        return { ok: true, value: undefined }
      },

      exit(key, quantity, destination, note, by) {
        const item = find(key)
        if (!item) return { ok: false, error: 'notFound' }
        if (item.status === 'saiu') return { ok: false, error: 'status' }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.quantity) return { ok: false, error: 'quantity' }
        const now = new Date().toISOString()
        const event: StockEvent = {
          kind: 'exit',
          at: now,
          by: actor(by),
          destination,
          note: note.trim() || undefined,
          quantity,
          from: item.palletId ?? null,
        }
        // ao sair, o item deixa o pallet
        save(
          split(item, quantity, (r) => ({
            ...r,
            status: 'saiu',
            destination,
            note: event.note,
            exitAt: now,
            palletId: undefined,
            history: [...r.history, event],
          })),
        )
        const changes: AuditChange[] = [{ field: 'stockStatus', before: statusValue(item.status), after: statusValue('saiu', destination) }]
        if (item.quantity > 1) changes.push({ field: 'quantity', after: { t: 'number', v: quantity } })
        if (item.palletId) changes.push({ field: 'pallet', before: palletValue(item.palletId) })
        if (event.note) changes.push({ field: 'note', after: text(event.note) })
        record({ where: 'estoque', action: 'stockExit', target: label(item), changes })
        return { ok: true, value: undefined }
      },
    }
  }, [items, records, pallets, setRecords, setPallets, record, typeName])

  return <EstoqueContext.Provider value={value}>{children}</EstoqueContext.Provider>
}
