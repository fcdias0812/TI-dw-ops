import { ListChecks, MonitorSmartphone } from 'lucide-react'
import { useState } from 'react'
import { TabPanel, Tabs } from '../../components/ui/Tabs'
import { useI18n } from '../../i18n/context'
import { Perguntas } from './Perguntas'
import { Tipos } from './Tipos'

type Tab = 'tipos' | 'perguntas'

interface DispositivosProps {
  /** Cargo com permissão Editar; só Ver = listas sem cadastrar nem alterar. */
  editable: boolean
}

/**
 * Cadastros › Dispositivos: as categorias de equipamento que se recebem (com as
 * informações pedidas na conferência) e as perguntas de Sim ou Não.
 */
export function Dispositivos({ editable }: DispositivosProps) {
  const { t } = useI18n()
  const p = t.dispositivos
  const [tab, setTab] = useState<Tab>('tipos')

  return (
    <Tabs
      label={p.tabs}
      value={tab}
      onChange={setTab}
      items={[
        { value: 'tipos', label: p.tabTypes, icon: <MonitorSmartphone aria-hidden /> },
        { value: 'perguntas', label: p.tabQuestions, icon: <ListChecks aria-hidden /> },
      ]}
    >
      <TabPanel value="tipos">
        <Tipos editable={editable} />
      </TabPanel>
      <TabPanel value="perguntas">
        <Perguntas editable={editable} />
      </TabPanel>
    </Tabs>
  )
}
