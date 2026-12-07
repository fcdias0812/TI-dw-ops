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

/**
 * Etapas em que o card de conferência (bipar) aparece. Depois delas os
 * equipamentos já devem estar todos conferidos: um que tenha ficado de fora
 * entra pelo botão "Adicionar equipamento".
 */
export const CHECK_IN_STAGES: readonly ProcessingStage[] = ['conferencia', 'aguardarCliente']

/**
 * Etapas em que cada equipamento tem cronômetro: bipar a etiqueta começa, bipar de novo para.
 * Vários equipamentos podem estar com o cronômetro rodando ao mesmo tempo.
 */
export const TIMED_STAGES: readonly ProcessingStage[] = ['sanitizacaoValidacao', 'instalacaoSO', 'testesGrade', 'limpeza', 'fotos']

/** Etapa dos testes e da grade: só sai com todos os equipamentos gradeados. */
export const GRADING_STAGE: ProcessingStage = 'testesGrade'

/** Grades, da melhor para a pior. A tecla 1–6 escolhe na janela de gradear. */
export const GRADES = ['AA', 'A', 'A-', 'B', 'C', 'D'] as const

export type Grade = (typeof GRADES)[number]

/** Grades da categoria A (revenda). As outras (B, C e D) vão para B2B. */
export const RESALE_GRADES: readonly Grade[] = ['AA', 'A', 'A-']

/** Etapas só da categoria A: os de grade B, C e D não passam por elas e esperam o Estoque. */
export const RESALE_ONLY_STAGES: readonly ProcessingStage[] = ['limpeza', 'fotos']

/**
 * Categorias de equipamento que seguem para a Limpeza e as Fotos (e vão para a planilha do
 * Estoque). As outras saem do lote em Testes + Grade e entram na tela Operação › Estoque.
 */
export const FULL_ROUTE_CATEGORIES: readonly string[] = ['notebook', 'macbook']

/** Depois desta etapa, os equipamentos fora de FULL_ROUTE_CATEGORIES já estão no Estoque. */
export const STOCK_ENTRY_AFTER: ProcessingStage = 'testesGrade'

/** Etapa das fotos: feita pelo celular, escaneando o QR Code da etiqueta e tirando 3 fotos. */
export const PHOTO_STAGE: ProcessingStage = 'fotos'

/** Categorias de equipamento que passam pelas Fotos; as outras não passam. */
export const PHOTO_CATEGORIES: readonly string[] = ['notebook', 'macbook']

/** As 3 fotos de cada equipamento, sempre na mesma ordem. */
export const PHOTO_SLOTS = [1, 2, 3] as const

export type PhotoSlot = (typeof PHOTO_SLOTS)[number]

/** Roteiro das fotos: MacBook usa a Recuperação do macOS; os outros, a BIOS. */
export const photoGuideOf = (category: string): 'mac' | 'bios' => (category === 'macbook' ? 'mac' : 'bios')

/**
 * Por que o equipamento não passa por esta etapa: grade B, C ou D na Limpeza ou nas Fotos,
 * ou categoria que não segue para elas (sai em Testes + Grade e vai para o Estoque). Sem grade, passa.
 */
export function skipReason(e: { grade?: Grade; category: string }, stage: ProcessingStage): 'grade' | 'category' | undefined {
  if (RESALE_ONLY_STAGES.includes(stage) && !FULL_ROUTE_CATEGORIES.includes(e.category)) return 'category'
  if (RESALE_ONLY_STAGES.includes(stage) && e.grade && !RESALE_GRADES.includes(e.grade)) return 'grade'
  if (stage === PHOTO_STAGE && !PHOTO_CATEGORIES.includes(e.category)) return 'category'
  return undefined
}

export const skipsStage = (e: { grade?: Grade; category: string }, stage: ProcessingStage) => !!skipReason(e, stage)

/** Etapa em que se enviam os documentos de sanitização e a validação. */
export const SANITIZATION_STAGE: ProcessingStage = 'sanitizacaoValidacao'

/** Documentos de sanitização por equipamento (ex.: PDF + JSON do ZipErase, PDF + XML do Blancco). */
export const DOCS_PER_DEVICE = 2

/** Validação da sanitização: 5% dos equipamentos, arredondando para cima (conta em inteiros, sem erro de vírgula). */
export const validationRequired = (devices: number) => Math.ceil((devices * 5) / 100)

/** Etapa em que o lote espera o cliente: não tem meta e congela o SLA global. */
export const SLA_PAUSE_STAGE: ProcessingStage = 'aguardarCliente'
