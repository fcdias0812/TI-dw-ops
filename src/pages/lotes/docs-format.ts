import type { LoteDocument } from '../../data/lotes-context'
import type { I18nValue } from '../../i18n/context'
import { fill } from '../../lib/fill'

/** Tamanho em KB (mínimo 1). */
export const sizeLabel = (bytes: number, formatNumber: I18nValue['formatNumber']) =>
  `${formatNumber(Math.max(1, Math.round(bytes / 1024)))} KB`

/** Linha de detalhes do documento: programa, formato, tamanho, quando e quem enviou. */
export function docMeta(d: LoteDocument, i18n: Pick<I18nValue, 't' | 'formatNumber' | 'formatDateTime'>) {
  const { t, formatNumber, formatDateTime } = i18n
  const parts = [d.tool ? t.docs.tools[d.tool] : null, d.format.toUpperCase(), sizeLabel(d.fileSize, formatNumber)].filter(Boolean)
  return `${parts.join(' · ')} · ${fill(t.docs.sentAt, { date: formatDateTime(new Date(d.uploadedAt)), name: d.userName })}`
}
