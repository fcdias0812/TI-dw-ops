import { Check } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

export interface MatrixRow {
  id: string
  label: string
  /** Etiqueta curta antes do nome (ex.: letra da coluna "B"). */
  badge?: string
  /** Detalhe abaixo do nome (ex.: grupo "Cliente"). */
  description?: string
}

export interface MatrixColumn {
  id: string
  label: string
  /** Detalhe abaixo do nome (ex.: "4 colunas"). */
  note?: string
}

interface CheckMatrixProps {
  /** Título da primeira coluna (ex.: "Coluna da planilha"). */
  rowHeader: string
  rows: MatrixRow[]
  /** Etapas, na ordem; cada uma ganha um número. */
  columns: MatrixColumn[]
  /** Para cada coluna (etapa), os ids das linhas marcadas. */
  value: Record<string, readonly string[]>
}

/**
 * Quadro só de consulta: itens nas linhas, etapas numeradas nas colunas e ✓ onde
 * o item é usado. Serve para conferir várias seleções de uma vez (ex.: pré-sets).
 * Item que não está em nenhuma etapa fica apagado. A primeira coluna fica presa
 * ao rolar para o lado; no computador o título fica preso ao rolar para baixo.
 */
export function CheckMatrix({ rowHeader, rows, columns, value }: CheckMatrixProps) {
  const { t } = useI18n()
  const sets = columns.map((col) => new Set(value[col.id] ?? []))
  return (
    <div className="relative overflow-x-auto rounded-lg border border-border bg-surface md:max-h-[55vh] md:overflow-y-auto">
      <table className="w-full border-separate border-spacing-0 text-left text-sm">
        <thead className="text-xs font-medium text-subtle">
          <tr>
            <th
              scope="col"
              className="sticky top-0 left-0 z-20 border-r border-b border-border bg-canvas px-3 py-2.5 align-bottom"
            >
              {rowHeader}
            </th>
            {columns.map((col, i) => (
              <th
                key={col.id}
                scope="col"
                className="sticky top-0 z-10 min-w-24 border-b border-border bg-canvas px-2 py-2.5 text-center align-bottom"
              >
                <span className="flex flex-col items-center gap-1">
                  <span
                    className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary-ink"
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span className="max-w-32 font-semibold break-words text-ink">{col.label}</span>
                  {col.note && <span className="font-normal">{col.note}</span>}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const used = sets.some((s) => s.has(row.id))
            return (
              <tr key={row.id} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-[5] max-w-44 min-w-36 border-r border-b border-border bg-surface px-3 py-2 text-left font-normal group-last:border-b-0 group-hover:bg-canvas sm:max-w-64"
                >
                  <span className={cn('block break-words', used ? 'font-medium text-ink' : 'text-subtle')}>
                    {row.badge && (
                      <span className="mr-1.5 inline-block min-w-7 rounded bg-neutral-soft px-1 text-center font-mono text-xs font-semibold text-neutral-ink">
                        {row.badge}
                      </span>
                    )}
                    {row.label}
                  </span>
                  {row.description && <span className="block text-xs text-subtle">{row.description}</span>}
                </th>
                {sets.map((s, i) => (
                  <td
                    key={columns[i].id}
                    className="border-b border-border px-2 py-2 text-center group-last:border-b-0 group-hover:bg-canvas"
                  >
                    {s.has(row.id) ? (
                      <>
                        <Check className="mx-auto size-4 text-primary" aria-hidden />
                        <span className="sr-only">{t.common.yes}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-neutral" aria-hidden>
                          ·
                        </span>
                        <span className="sr-only">{t.common.no}</span>
                      </>
                    )}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
