import type { LocalizedName } from '../../data/devices-context'
import { LANGUAGES, useI18n } from '../../i18n/context'
import { Field } from './Field'

interface LocalizedFieldsProps {
  /** O que se digita (ex.: "Nome da categoria"). */
  label: string
  value: LocalizedName
  onChange: (value: LocalizedName) => void
  /** Erro do português (vazio, repetido…). */
  error?: string
  required?: boolean
  /** Dica embaixo dos campos. */
  hint?: string
}

/**
 * Nome digitado nos 3 idiomas do sistema: português obrigatório; inglês e
 * mandarim podem ficar vazios (aí aparece o português). Lado a lado no
 * computador, um embaixo do outro no celular.
 */
export function LocalizedFields({ label, value, onChange, error, required, hint }: LocalizedFieldsProps) {
  const { t } = useI18n()
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {LANGUAGES.map((lang) => (
          <Field
            key={lang}
            label={t.languages[lang]}
            value={value[lang] ?? ''}
            onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
            required={required && lang === 'pt-BR'}
            error={lang === 'pt-BR' ? error : undefined}
            lang={lang}
            autoComplete="off"
            className="[&>label]:text-xs [&>label]:font-normal [&>label]:text-muted"
          />
        ))}
      </div>
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </fieldset>
  )
}
