import { useRef, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Card, CardHeader } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { ScanField } from '../../components/ui/ScanField'
import { Timeline } from '../../components/ui/Timeline'
import { PROCESSING_STAGES } from '../../config/processing'
import { findConferido, findSheetRow } from '../../data/device-lookup'
import { nameIn, useDevices } from '../../data/devices-context'
import type { Equipamento, Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { EquipamentoDialog, type ScanResult } from './EquipamentoDialog'
import { EquipamentosList } from './EquipamentosList'

interface LoteProcessamentoProps {
  lote: Lote
  /** Cargo com permissão Editar: pode conferir (bipar) equipamentos. */
  editable: boolean
}

/**
 * Aba Processamento do lote: linha do tempo (todo lote começa na Conferência),
 * o campo de bipar e a lista de equipamentos conferidos.
 */
export function LoteProcessamento({ lote, editable }: LoteProcessamentoProps) {
  const { t, lang, formatNumber } = useI18n()
  const { types } = useDevices()
  const l = t.lotes
  const d = t.devices
  // só as categorias ativas aparecem para bipar
  const activeTypes = types.filter((x) => x.active)
  const [chosen, setCategory] = useState('notebook')
  const category = activeTypes.some((x) => x.id === chosen) ? chosen : (activeTypes[0]?.id ?? '')
  const withImei = !!activeTypes.find((x) => x.id === category)?.fields.includes('imei')
  const [value, setValue] = useState('')
  const [scanError, setScanError] = useState<string>()
  const [scan, setScan] = useState<ScanResult | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  /** Equipamento aberto pela lista para corrigir. */
  const [editing, setEditing] = useState<Equipamento | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const equipamentos = lote.equipamentos ?? []

  function search() {
    setSaved(null)
    const code = value.trim()
    if (!code) {
      setScanError(l.scanEmpty)
      return
    }
    if (!category) {
      setScanError(l.noActiveCategory)
      return
    }
    if (findConferido(equipamentos, code)) {
      setScanError(fill(l.duplicate, { value: code }))
      return
    }
    setScanError(undefined)
    setScan({
      category,
      value: code,
      row: findSheetRow(lote.spreadsheet, code, withImei),
    })
  }

  function closeDialog() {
    setScan(null)
    // de volta ao campo, pronto para o próximo (a janela devolve o foco antes; isto vem depois)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const count = equipamentos.length

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title={l.timelineTitle} description={l.timelineDescription} />
        <div className="p-5">
          <Timeline label={l.timelineTitle} current={0} items={PROCESSING_STAGES.map((id) => ({ id, title: l.stages[id] }))} />
        </div>
      </Card>

      {editable && (
        <Card>
          <CardHeader title={l.checkInTitle} description={l.checkInDescription} />
          <div className="flex flex-col gap-3 p-5">
            {!lote.spreadsheet && <Alert tone="info">{l.noSpreadsheetNote}</Alert>}
            <ScanField
              kindLabel={d.category}
              kind={category}
              onKindChange={setCategory}
              kindOptions={activeTypes.map((x) => ({ value: x.id, label: nameIn(x.name, lang) }))}
              label={withImei ? l.scanLabelImei : l.scanLabel}
              value={value}
              onValueChange={(v) => {
                setValue(v)
                setScanError(undefined)
              }}
              buttonLabel={l.scanButton}
              onSubmit={search}
              error={scanError}
              inputRef={inputRef}
            />
            <p className="min-h-5 text-sm text-success-ink" aria-live="polite">
              {saved && fill(l.deviceSaved, { serial: saved })}
            </p>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title={l.devicesTitle}
          description={count === 1 ? l.devicesCountOne : fill(l.devicesCount, { count: formatNumber(count) })}
        />
        <div className="p-5">
          <EquipamentosList equipamentos={equipamentos} onOpen={editable ? setEditing : undefined} />
        </div>
      </Card>

      <Dialog open={scan !== null} onOpenChange={(open) => !open && closeDialog()}>
        {scan && (
          <EquipamentoDialog
            key={`${scan.category}|${scan.value}`}
            lote={lote}
            scan={scan}
            onClose={closeDialog}
            onSaved={(serial) => {
              setValue('')
              setSaved(serial)
              closeDialog()
            }}
          />
        )}
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <EquipamentoDialog
            key={editing.id}
            lote={lote}
            equipamento={editing}
            onClose={() => setEditing(null)}
            onSaved={(serial) => {
              setSaved(serial)
              setEditing(null)
            }}
          />
        )}
      </Dialog>
    </div>
  )
}
