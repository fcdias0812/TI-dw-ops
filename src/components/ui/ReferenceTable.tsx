import type { ReactNode } from 'react'

/** Conteúdo de uma célula: texto, lista de itens (vira lista com marcadores) ou outro elemento. */
type Cell = string | readonly string[] | ReactNode

interface ReferenceTableProps {
  /** Títulos das colunas; a primeira é o nome de cada linha (ex.: a grade). */
  columns: readonly string[]
  rows: readonly { id: string; cells: readonly Cell[] }[]
}

function CellContent({ value }: { value: Cell }) {
  if (Array.isArray(value)) {
    return (
      <ul className="flex list-disc flex-col gap-0.5 pl-4">
        {value.map((item: string) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }
  return <>{value}</>
}

/**
 * Tabela de consulta (só leitura, sem ordenar nem filtrar), para explicar uma regra
 * (ex.: o que cada grade quer dizer). No celular cada linha vira um bloco, com o título
 * de cada coluna em cima do conteúdo.
 */
export function ReferenceTable({ columns, rows }: ReferenceTableProps) {
  const [head, ...rest] = columns
  return (
    <>
      <table className="hidden w-full border-collapse text-left text-sm sm:table">
        <thead>
          <tr className="border-b border-border-strong">
            {columns.map((c) => (
              <th key={c} scope="col" className="px-3 py-2 text-xs font-semibold text-subtle uppercase">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border align-top last:border-b-0">
              <th scope="row" className="px-3 py-2.5 text-base font-bold whitespace-nowrap text-ink">
                <CellContent value={r.cells[0]} />
              </th>
              {r.cells.slice(1).map((c, i) => (
                <td key={rest[i]} className="px-3 py-2.5 text-ink">
                  <CellContent value={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col gap-2 sm:hidden">
        {rows.map((r) => (
          <section key={r.id} aria-label={`${head}: ${r.id}`} className="rounded-lg border border-border p-3">
            <p className="text-base font-bold text-ink">
              <CellContent value={r.cells[0]} />
            </p>
            <dl className="mt-1.5 flex flex-col gap-1.5">
              {r.cells.slice(1).map((c, i) => (
                <div key={rest[i]}>
                  <dt className="text-xs font-semibold text-subtle uppercase">{rest[i]}</dt>
                  <dd className="text-ink">
                    <CellContent value={c} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  )
}
