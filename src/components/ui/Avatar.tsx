import { cn } from '../../lib/cn'

/** Círculo com as iniciais do login (ex.: "joao.silva" → "JS"). */
function initials(login: string) {
  const parts = login.split(/[.\s_-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : login.slice(0, 2)
  return letters.toUpperCase()
}

export function Avatar({ login, className }: { login: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary-ink',
        className,
      )}
    >
      {initials(login)}
    </span>
  )
}
