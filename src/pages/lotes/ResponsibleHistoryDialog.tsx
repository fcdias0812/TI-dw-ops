import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import type { Lote } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { ResponsibleHistoryTable } from './ResponsibleHistoryTable'

/** Janela só de consulta: quem foi responsável pelo lote e em qual período. */
export function ResponsibleHistoryDialog({ lote }: { lote: Lote }) {
  const { t } = useI18n()
  const l = t.lotes

  return (
    <DialogContent
      title={l.historyTitle}
      description={fill(l.historyDescription, { code: lote.code })}
      closeLabel={t.versions.close}
    >
      <ResponsibleHistoryTable lote={lote} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">{t.versions.close}</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}
