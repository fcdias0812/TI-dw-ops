import { Download, MoreHorizontal, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { Tooltip } from '../../components/ui/Tooltip'
import { downloadFile } from '../../data/document-store'
import { useLotes, type LoteDocument } from '../../data/lotes-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { RemoveDialog } from '../sla/RemoveDialog'

interface DocActionsProps {
  loteId: string
  doc: LoteDocument
  /** Pode excluir (cargo com Editar e lote na etapa de sanitização). */
  removable: boolean
  /** Outras opções antes de Baixar (ex.: "Anexar a um equipamento"). */
  extra?: { label: string; icon: React.ReactNode; onSelect: () => void }
}

/** Menu de ações de um documento: baixar e, quando pode, excluir (com confirmação). */
export function DocActions({ loteId, doc, removable, extra }: DocActionsProps) {
  const { t } = useI18n()
  const { removeDocument } = useLotes()
  const d = t.docs
  const [dialog, setDialog] = useState<'remove' | 'missing' | null>(null)

  async function download() {
    const ok = await downloadFile(doc.id, doc.fileName).catch(() => false)
    if (!ok) setDialog('missing')
  }

  return (
    <>
      <Menu>
        <Tooltip content={t.common.actions}>
          <MenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={fill(d.fileActions, { name: doc.fileName })}>
              <MoreHorizontal aria-hidden />
            </Button>
          </MenuTrigger>
        </Tooltip>
        <MenuContent>
          {extra && (
            <MenuItem icon={extra.icon} onSelect={extra.onSelect}>
              {extra.label}
            </MenuItem>
          )}
          <MenuItem icon={<Download aria-hidden />} onSelect={() => void download()}>
            {d.download}
          </MenuItem>
          {removable && (
            <>
              <MenuSeparator />
              <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog('remove')}>
                {d.remove}
              </MenuItem>
            </>
          )}
        </MenuContent>
      </Menu>
      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        {dialog === 'remove' && (
          <RemoveDialog
            title={d.removeTitle}
            message={fill(d.removeConfirm, { name: doc.fileName })}
            onConfirm={() => void removeDocument(loteId, doc.id).then((r) => r.ok && setDialog(null))}
          />
        )}
        {dialog === 'missing' && (
          <DialogContent size="confirm" title={d.download} closeLabel={t.versions.close}>
            <Alert tone="danger">{d.downloadError}</Alert>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">{t.versions.close}</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
