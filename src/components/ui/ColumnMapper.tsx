import type { ReactNode } from 'react'
import { Select, type SelectOption } from './Select'

export interface ColumnMapperRow {
  id: string
  /** Letra da coluna (A, B… AA). */
  badge: string
  /** Título da coluna na planilha. */
  label: string
  /** Textos acima do título (ex.: "HDD INFORMATION › HDD #1"); longos aparecem em até duas linhas. */
  description?: string
}

interface ColumnMapperProps<T extends string> {
  rows: ColumnMapperRow[]
  /** Conteúdos possíveis; o primeiro é "Deixar em branco". */
  options: SelectOption<T>[]
  /** Coluna → conteúdo escolhido. */
  value: Record<string, T>
  onChange: (id: string, value: T) => void
  /** Escolhas a mais da coluna, embaixo do conteúdo (ex.: idioma, perguntas da observação). */
  renderExtra?: (id: string) => ReactNode
  columnHeader: string
  dataHeader: string
  /** Nome da escolha para leitores de tela (ex.: "O que vai na coluna A (SERIAL)"). */
  selectLabel: (row: ColumnMapperRow) => string
  /** Texto quando não há colunas. */
  empty: string
  disabled?: boolean
}

/**
 * Associação de colunas: uma linha por coluna da planilha, com a letra e o título
 * à esquerda e o que o sistema escreve nela à direita (no celular, embaixo).
 * Escolhas a mais (idioma, perguntas) aparecem logo abaixo do conteúdo da coluna.
 */
export function ColumnMapper<T extends string>({
  rows,
  options,
  value,
  onChange,
  renderExtra,
  columnHeader,
  dataHeader,
  selectLabel,
  empty,
  disabled,
}: ColumnMapperProps<T>) {
  if (rows.length === 0) {
    return <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-subtle">{empty}</p>
  }
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1fr)_17rem] gap-4 bg-neutral-soft px-4 py-2 text-xs font-semibold text-muted sm:grid"
      >
        <span>{columnHeader}</span>
        <span>{dataHeader}</span>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((row) => {
          const extra = renderExtra?.(row.id)
          return (
            <li key={row.id} className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_17rem] sm:items-start sm:gap-4">
              <div className="flex min-w-0 items-start gap-2 sm:pt-2">
                <span className="shrink-0 rounded bg-neutral-soft px-1.5 py-0.5 font-mono text-xs font-semibold text-muted">
                  {row.badge}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium wrap-anywhere text-ink">{row.label}</span>
                  {row.description && (
                    // textos longos acima do título (ex.: instruções do modelo): duas linhas, o resto ao passar o mouse
                    <span className="line-clamp-2 text-xs wrap-anywhere text-subtle" title={row.description}>
                      {row.description}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <Select
                  label={selectLabel(row)}
                  value={value[row.id] ?? options[0].value}
                  onChange={(v) => onChange(row.id, v)}
                  options={options}
                  disabled={disabled}
                  className="w-full"
                />
                {extra}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
