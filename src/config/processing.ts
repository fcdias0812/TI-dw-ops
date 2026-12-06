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
  'cod',
  'estoque',
] as const

export type ProcessingStage = (typeof PROCESSING_STAGES)[number]

/** Etapas por onde todo lote passa: não dá para tirar do lote nem da categoria. */
export const MANDATORY_STAGES: readonly ProcessingStage[] = ['conferencia', 'estoque']

/** Lote sem etapas escolhidas (cadastrado antes da escolha existir): todas menos COD. */
export const LEGACY_ROUTE: readonly ProcessingStage[] = PROCESSING_STAGES.filter((s) => s !== 'cod')

/** Etapas na ordem do processamento, sem repetir e sempre com as obrigatórias. */
export function normalizeRoute(list: Iterable<string>): ProcessingStage[] {
  const set = new Set<string>([...list, ...MANDATORY_STAGES])
  return PROCESSING_STAGES.filter((s) => set.has(s))
}

/** Mesmas etapas (as duas listas já na ordem do processamento). */
export const sameRoute = (a: readonly ProcessingStage[], b: readonly ProcessingStage[]) =>
  a.length === b.length && a.every((s, i) => s === b[i])

/** Etapa em que o lote espera o cliente: não tem meta e congela o SLA global. */
export const SLA_PAUSE_STAGE: ProcessingStage = 'aguardarCliente'
