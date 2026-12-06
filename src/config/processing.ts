/**
 * Estágios do processamento de um lote, na ordem em que acontecem.
 * O nome de cada um fica em `lotes.stages.<id>` nos 3 idiomas.
 */
export const PROCESSING_STAGES = [
  'conferencia',
  'aguardarCliente',
  'sanitizacaoValidacao',
  'instalacaoSO',
  'testesGrade',
  'limpeza',
  'fotos',
  'estoque',
] as const

export type ProcessingStage = (typeof PROCESSING_STAGES)[number]

/** Etapa em que o lote espera o cliente: não tem meta e congela o SLA global. */
export const SLA_PAUSE_STAGE: ProcessingStage = 'aguardarCliente'
