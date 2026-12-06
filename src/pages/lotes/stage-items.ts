import type { StagePickerItem } from '../../components/ui/StagePicker'
import { MANDATORY_STAGES, PROCESSING_STAGES, type ProcessingStage } from '../../config/processing'
import type { Dictionary } from '../../i18n/locales/pt-BR'

/**
 * Etapas para o StagePicker, na ordem do processo: as obrigatórias travadas
 * ("Obrigatória") e, num lote que já andou, as que ficaram para trás.
 */
export function stagePickerItems(t: Dictionary, past?: Set<ProcessingStage>): StagePickerItem<ProcessingStage>[] {
  return PROCESSING_STAGES.map((s) => ({
    value: s,
    label: t.lotes.stages[s],
    locked: MANDATORY_STAGES.includes(s) ? t.lotes.stageMandatory : past?.has(s) ? t.lotes.stagePast : undefined,
  }))
}
