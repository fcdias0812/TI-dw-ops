import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { QrScanner } from '../../components/ui/QrScanner'
import { ScanField } from '../../components/ui/ScanField'
import { useI18n } from '../../i18n/context'

interface QrScanDialogProps {
  /** Leu (ou digitou) um código. */
  onCode: (code: string) => void
  /** O que deu errado com o último código (ex.: não é do lote); a câmera espera "Escanear de novo". */
  error?: string
  onRetry: () => void
}

/**
 * Janela para escanear o QR Code da etiqueta com a câmera do celular. Sem câmera
 * (ou no computador), dá para digitar o serial embaixo.
 */
export function QrScanDialog({ onCode, error, onRetry }: QrScanDialogProps) {
  const { t } = useI18n()
  const p = t.photos
  const [value, setValue] = useState('')
  const [empty, setEmpty] = useState(false)
  // cada nova tentativa abre a câmera de novo
  const [attempt, setAttempt] = useState(0)

  return (
    <DialogContent title={p.scanTitle} description={p.scanDescription} closeLabel={t.versions.close} focusField={false}>
      <div className="flex flex-col gap-4">
        {error ? (
          <div className="flex flex-col items-start gap-3">
            <Alert tone="danger">{error}</Alert>
            <Button
              icon={<RotateCcw className="size-4" aria-hidden />}
              onClick={() => {
                setAttempt((n) => n + 1)
                onRetry()
              }}
            >
              {p.scanAgain}
            </Button>
          </div>
        ) : (
          <QrScanner
            key={attempt}
            onResult={onCode}
            label={p.cameraLabel}
            startingText={p.cameraStarting}
            hint={p.cameraHint}
            deniedText={p.cameraDenied}
            unavailableText={p.cameraUnavailable}
          />
        )}
        <ScanField
          label={p.manualLabel}
          value={value}
          onValueChange={(v) => {
            setValue(v)
            setEmpty(false)
          }}
          buttonLabel={p.manualButton}
          onSubmit={() => {
            const code = value.trim()
            if (!code) {
              setEmpty(true)
              return
            }
            setValue('')
            onCode(code)
          }}
          error={empty ? t.timer.scanEmpty : undefined}
        />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.common.cancel}</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}
