import { RELEASES, type ChangeType, type Release } from '../../config/versions'
import { useI18n } from '../../i18n/context'
import { StatusBadge, type Tone } from '../ui/StatusBadge'

const toneByType: Record<ChangeType, Tone> = {
  novo: 'info',
  ajuste: 'neutral',
  correcao: 'success',
}

/** Agrupa as versões por data, mantendo a ordem (mais nova primeiro). */
function groupByDate(releases: Release[]) {
  const groups: Array<{ date: string; releases: Release[] }> = []
  for (const r of releases) {
    const last = groups[groups.length - 1]
    if (last && last.date === r.date) last.releases.push(r)
    else groups.push({ date: r.date, releases: [r] })
  }
  return groups
}

/** Conteúdo da janela "Histórico de versões": datas → versões → mudanças. */
export function VersionHistory() {
  const { t, lang, formatDate } = useI18n()
  const current = RELEASES[0]?.version

  return (
    <ol className="flex flex-col gap-6">
      {groupByDate(RELEASES).map((group) => (
        <li key={group.date}>
          <h3 className="sticky -top-5 z-10 -mx-6 bg-surface/95 px-6 py-1.5 text-xs font-semibold tracking-wide text-subtle uppercase backdrop-blur">
            <time dateTime={group.date}>{formatDate(new Date(`${group.date}T12:00:00-03:00`))}</time>
          </h3>
          <ol className="mt-2 flex flex-col gap-3">
            {group.releases.map((r) => (
              <li key={r.version} className="rounded-xl border border-border p-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-ink">v{r.version}</span>
                  {r.version === current && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-ink">
                      {t.versions.current}
                    </span>
                  )}
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  {r.changes.map((c, i) => (
                    <li key={i} className="flex flex-col items-start gap-1 sm:flex-row sm:gap-3">
                      <span className="w-28 shrink-0">
                        <StatusBadge tone={toneByType[c.type]} label={t.versions.types[c.type]} />
                      </span>
                      <span className="text-sm text-muted">{c.text[lang]}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  )
}
