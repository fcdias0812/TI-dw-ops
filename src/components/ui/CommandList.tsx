interface CommandListProps {
  /** Comandos na ordem em que são digitados, cada um com o que ele mostra. */
  items: readonly { command: string; caption: string }[]
}

/**
 * Comandos para digitar (ex.: no Terminal do Mac), em fonte de código e quebrando
 * linha quando não cabem, com o que cada um mostra embaixo.
 */
export function CommandList({ items }: CommandListProps) {
  return (
    <ol className="flex flex-col gap-2">
      {items.map((item, i) => (
        <li key={item.command} className="flex flex-col gap-0.5">
          <code className="rounded-md border border-border bg-surface px-2 py-1.5 font-mono text-[0.8125rem] wrap-anywhere text-ink">
            <span aria-hidden className="mr-2 text-subtle select-none">
              {i + 1}.
            </span>
            {item.command}
          </code>
          <span className="text-xs">{item.caption}</span>
        </li>
      ))}
    </ol>
  )
}
