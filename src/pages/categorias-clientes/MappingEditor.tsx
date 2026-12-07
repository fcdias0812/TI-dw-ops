import { Checkbox } from '../../components/ui/CheckList'
import { ColumnMapper } from '../../components/ui/ColumnMapper'
import { Select } from '../../components/ui/Select'
import { SHEET_DATA, TRANSLATED_DATA, sourceOf, type ColumnMapping, type SheetData } from '../../config/sheets'
import type { TemplateColumn } from '../../data/clientes-context'
import { useDevices } from '../../data/devices-context'
import { LANGUAGES, useI18n, type Language } from '../../i18n/context'
import { fill } from '../../lib/fill'

const NONE = '__none'
type Choice = SheetData | typeof NONE

interface MappingEditorProps {
  columns: TemplateColumn[]
  mapping: ColumnMapping
  onChange: (mapping: ColumnMapping) => void
  /** Texto quando não há colunas. */
  empty: string
  disabled?: boolean
}

/**
 * O que vai em cada coluna da planilha (pré-set ou planilha do Estoque): conteúdo,
 * idioma (categoria e observação) e as perguntas que entram na observação.
 */
export function MappingEditor({ columns, mapping, onChange, empty, disabled }: MappingEditorProps) {
  const { t } = useI18n()
  const { questions, questionText } = useDevices()
  const s = t.sheets

  const set = (key: string, next: ColumnMapping[string] | undefined) => {
    const copy = { ...mapping }
    if (next) copy[key] = next
    else delete copy[key]
    onChange(copy)
  }

  return (
    <ColumnMapper<Choice>
      rows={columns.map((col) => ({
        id: col.key,
        badge: col.key,
        label: col.title,
        description: col.groups.length > 0 ? col.groups.join(' › ') : undefined,
      }))}
      options={[{ value: NONE, label: s.none }, ...SHEET_DATA.map((d) => ({ value: d, label: s.data[d] }))]}
      value={Object.fromEntries(columns.map((col) => [col.key, mapping[col.key]?.data ?? NONE]))}
      onChange={(key, v) => set(key, v === NONE ? undefined : sourceOf(v, mapping[key]?.lang))}
      columnHeader={s.colColumn}
      dataHeader={s.colData}
      selectLabel={(row) => fill(s.selectLabel, { column: row.badge, title: row.label })}
      empty={empty}
      disabled={disabled}
      renderExtra={(key) => {
        const source = mapping[key]
        if (!source || !TRANSLATED_DATA.includes(source.data)) return null
        const chosen = source.questions ?? []
        return (
          <>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-xs font-medium text-muted">{s.langLabel}</span>
              <Select<Language>
                label={fill(s.langSelectLabel, { column: key })}
                value={source.lang ?? 'pt-BR'}
                onChange={(lang) => set(key, { ...source, lang })}
                options={LANGUAGES.map((l) => ({ value: l, label: t.languages[l] }))}
                disabled={disabled}
                className="min-w-0 flex-1"
              />
            </div>
            {source.data === 'observacoes' && (
              <fieldset className="flex flex-col gap-2 rounded-md border border-border p-2.5">
                <legend className="px-1 text-xs font-medium text-muted">{s.questionsLabel}</legend>
                {questions.map((q) => (
                  <Checkbox
                    key={q.id}
                    label={questionText(q.id)}
                    checked={chosen.includes(q.id)}
                    onChange={(on) =>
                      set(key, {
                        ...source,
                        // mantém a ordem da lista de perguntas
                        questions: questions.map((x) => x.id).filter((id) => (id === q.id ? on : chosen.includes(id))),
                      })
                    }
                    disabled={disabled}
                  />
                ))}
                {chosen.length === 0 && <p className="text-xs text-warning-ink">{s.questionsEmpty}</p>}
              </fieldset>
            )}
          </>
        )
      }}
    />
  )
}
