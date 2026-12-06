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
