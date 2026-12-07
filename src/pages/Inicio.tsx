import { Activity, Building2, Gauge, ShieldCheck, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAuth } from '../auth/context'
import { TabPanel, Tabs } from '../components/ui/Tabs'
import { canView } from '../config/permissions'
import { useCargos } from '../data/cargos-context'
import { useI18n } from '../i18n/context'
import { addDays } from '../lib/business-time'
import { todayISO } from '../lib/dates'
import { useNow } from '../lib/use-now'
import { usePersistentState } from '../lib/use-persistent-state'
import { ClientesTab } from './inicio/ClientesTab'
import { DashboardContext, type DashboardShared } from './inicio/dashboard'
import { DesempenhoTab } from './inicio/DesempenhoTab'
import type { Period } from './inicio/metrics'
import { OperacaoTab } from './inicio/OperacaoTab'
import { ProducaoTab } from './inicio/ProducaoTab'
import { QualidadeTab } from './inicio/QualidadeTab'

type DashTab = 'operacao' | 'producao' | 'qualidade' | 'clientes' | 'desempenho'

interface InicioProps {
  /** Abre a página do lote (vai para Operação › Lotes). */
  onOpenLote: (id: string) => void
}

/** Últimos 30 dias, contando hoje. */
const lastDays = (): Period => {
  const today = todayISO()
  return { from: addDays(today, -29), to: today }
}

/**
 * Início: os painéis (dashboards). Os de lotes (Operação, Produção, Qualidade e
 * Clientes) aparecem para quem pode ver Operação › Lotes; o Desempenho, para todos
 * (cada um vê o seu, ou a equipe toda com a permissão especial).
 */
export function Inicio({ onOpenLote }: InicioProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { accessOf } = useCargos()
  const d = t.dashboard
  const seesLots = canView(accessOf(user?.role, 'lotes'))
  const [saved, setTab] = usePersistentState<DashTab>('dwops.inicioTab', 'operacao')
  const [period, setPeriod] = useState<Period>(lastDays)
  const now = useNow()

  const tabs = [
    ...(seesLots
      ? [
          { value: 'operacao' as const, label: d.tabs.operacao, icon: <Activity aria-hidden /> },
          { value: 'producao' as const, label: d.tabs.producao, icon: <Gauge aria-hidden /> },
          { value: 'qualidade' as const, label: d.tabs.qualidade, icon: <ShieldCheck aria-hidden /> },
          { value: 'clientes' as const, label: d.tabs.clientes, icon: <Building2 aria-hidden /> },
        ]
      : []),
    { value: 'desempenho' as const, label: d.tabs.desempenho, icon: <UserRound aria-hidden /> },
  ]
  const tab = tabs.some((x) => x.value === saved) ? saved : tabs[0].value

  const shared = useMemo<DashboardShared>(
    () => ({ period, setPeriod, now, onOpenLote: seesLots ? onOpenLote : undefined }),
    [period, now, seesLots, onOpenLote],
  )

  return (
    <DashboardContext.Provider value={shared}>
      <Tabs value={tab} onChange={setTab} items={tabs} label={d.tabsLabel}>
        {tabs.map((x) => (
          <TabPanel key={x.value} value={x.value}>
            {x.value === 'operacao' && <OperacaoTab />}
            {x.value === 'producao' && <ProducaoTab />}
            {x.value === 'qualidade' && <QualidadeTab />}
            {x.value === 'clientes' && <ClientesTab />}
            {x.value === 'desempenho' && <DesempenhoTab />}
          </TabPanel>
        ))}
      </Tabs>
    </DashboardContext.Provider>
  )
}
