/** Tamanho da etiqueta do equipamento, em milímetros. */
export interface LabelSize {
  width: number
  height: number
}

/** Tamanho que a etiqueta aceita (mm). */
export const LABEL_MIN = 15
export const LABEL_MAX = 150

/** Começa no tamanho comum de etiqueta pequena de impressora térmica. */
export const DEFAULT_LABEL_SIZE: LabelSize = { width: 50, height: 25 }

/** Guardado no navegador: a impressora fica ligada no computador. */
export const LABEL_SIZE_KEY = 'dwops.labelSize'
