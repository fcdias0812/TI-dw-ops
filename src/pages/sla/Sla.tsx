import { CalendarOff, Clock, Palmtree, Target } from 'lucide-react'
import { useState } from 'react'
import { TabPanel, Tabs } from '../../components/ui/Tabs'
import { useI18n } from '../../i18n/context'
import { SlaExpediente } from './SlaExpediente'
import { SlaFeriados } from './SlaFeriados'
import { SlaFerias } from './SlaFerias'
import { SlaMetas } from './SlaMetas'

type Tab = 'metas' | 'expediente' | 'feriados' | 'ferias'

/**
 * Cadastros › SLA: meta de tempo de cada etapa do lote e o calendário da
 * empresa (expediente, feriados e férias coletivas), usado para contar só o
 * tempo de trabalho.
 */
export function Sla({ editable }: { editable: boolean }) {
  const { t } = useI18n()
  const s = t.sla
  const [tab, setTab] = useState<Tab>('metas')

  return (
    <Tabs
      label={s.tabs}
      value={tab}
      onChange={setTab}
      items={[
        { value: 'metas', label: s.tabTargets, icon: <Target aria-hidden /> },
        { value: 'expediente', label: s.tabSchedule, icon: <Clock aria-hidden /> },
        { value: 'feriados', label: s.tabHolidays, icon: <CalendarOff aria-hidden /> },
        { value: 'ferias', label: s.tabVacations, icon: <Palmtree aria-hidden /> },
      ]}
    >
      <TabPanel value="metas">
        <SlaMetas editable={editable} />
      </TabPanel>
      <TabPanel value="expediente">
        <SlaExpediente editable={editable} />
      </TabPanel>
      <TabPanel value="feriados">
        <SlaFeriados editable={editable} />
      </TabPanel>
      <TabPanel value="ferias">
        <SlaFerias editable={editable} />
      </TabPanel>
    </Tabs>
  )
}
