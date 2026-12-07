import { Boxes, Layers } from 'lucide-react'
import { useState } from 'react'
import { TabPanel, Tabs } from '../../components/ui/Tabs'
import { useEstoque } from '../../data/estoque-context'
import { useI18n } from '../../i18n/context'
import { Pallets } from './Pallets'
import { palletFromScan } from './stock-format'
import { StockItems } from './StockItems'

type Tab = 'items' | 'pallets'

interface EstoqueProps {
  editable: boolean
  /** Código do pallet vindo do QR Code da folha (endereço ?pallet=DW-0001), ou null. */
  palletLink: string | null
  /** O link do QR Code já foi usado (a pessoa saiu do pallet ou abriu outro). */
  onPalletLinkUsed: () => void
}

/** Operação › Estoque: abas Ativos de TI e Pallets. */
export function Estoque({ editable, palletLink, onPalletLinkUsed }: EstoqueProps) {
  const { t } = useI18n()
  const { pallets } = useEstoque()
  const s = t.stock
  const [tab, setTab] = useState<Tab>(palletLink ? 'pallets' : 'items')
  const [openId, setOpenId] = useState<string | null>(null)
  // aberto pelo QR Code: o pallet do link (quando os pallets já chegaram do servidor)
  const linkCode = palletLink ? palletFromScan(palletLink) : null
  const linked = linkCode ? pallets.find((p) => p.code.toUpperCase() === linkCode) : undefined
  const current = openId ?? linked?.id ?? null

  function open(id: string) {
    setOpenId(id)
    onPalletLinkUsed()
  }
  function close() {
    setOpenId(null)
    onPalletLinkUsed()
  }

  return (
    <Tabs
      value={tab}
      onChange={setTab}
      label={s.tabsLabel}
      items={[
        { value: 'items', label: s.tabs.items, icon: <Boxes aria-hidden /> },
        { value: 'pallets', label: s.tabs.pallets, icon: <Layers aria-hidden /> },
      ]}
    >
      <TabPanel value="items">
        <StockItems editable={editable} />
      </TabPanel>
      <TabPanel value="pallets">
        <Pallets editable={editable} openId={current} onOpen={open} onClose={close} missingLink={linkCode && !linked ? linkCode : null} />
      </TabPanel>
    </Tabs>
  )
}
