import type { Column } from '../components/ui/Table'

/** Ordenação e páginas das listas (Table + Pagination). */

export interface SortState {
  key: string
  dir: 'asc' | 'desc'
}

/** Linhas na ordem pedida (texto em ordem alfabética do idioma, números pelo valor). */
export function sortRows<Row>(rows: Row[], columns: Column<Row>[], sort: SortState | null, lang: string) {
  const column = sort && columns.find((c) => c.key === sort.key)
  if (!sort || !column?.sortValue) return rows
  const value = column.sortValue
  const collator = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' })
  const sign = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = value(a)
    const y = value(b)
    // vazio fica sempre no fim
    if (x === '' && y !== '') return 1
    if (y === '' && x !== '') return -1
    const diff = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))
    return diff * sign
  })
}

/** Quantas linhas por página a pessoa pode escolher. */
export const PAGE_SIZES = [10, 25, 50] as const
export type PageSize = (typeof PAGE_SIZES)[number]

/** Página válida (a lista pode ter diminuído depois de um filtro) e as linhas dela. */
export function pageOf<Row>(rows: Row[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = Math.min(Math.max(1, page), pages)
  return { pages, current, rows: rows.slice((current - 1) * size, current * size) }
}
