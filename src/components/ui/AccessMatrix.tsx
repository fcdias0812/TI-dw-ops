import type { ReactNode } from 'react'
import { ACCESS_LEVELS, type Access } from '../../config/permissions'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { SegmentedControl } from './SegmentedControl'

export interface AccessRow<K extends string> {
  id: K
  label: string
  icon?: ReactNode
  /** Módulo só de consulta: a opção Editar aparece desativada. */
  viewOnly?: boolean
}

interface AccessMatrixProps<K extends string> {
  rows: AccessRow<K>[]
  value: Partial<Record<K, Access>>
  onChange: (id: K, access: Access) => void
  /** Nada pode mudar (ex.: cargo Administrador, ou o próprio cargo). */
  disabled?: boolean
  className?: string
}

/**
 * Permissões por módulo: uma linha por módulo, com o seletor
 * Sem acesso / Ver / Editar (editar já inclui ver).
 */
export function AccessMatrix<K extends string>({ rows, value, onChange, disabled, className }: AccessMatrixProps<K>) {
  const { t } = useI18n()
  return (
    <ul className={cn('divide-y divide-border rounded-xl border border-border', className)}>
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
          <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
            {row.icon && <span className="text-subtle [&_svg]:size-4">{row.icon}</span>}
            {row.label}
          </span>
          <SegmentedControl<Access>
            label={row.label}
            value={value[row.id] ?? 'none'}
            onChange={(access) => onChange(row.id, access)}
            options={ACCESS_LEVELS.map((level) => ({
              value: level,
              label: t.access[level],
              disabled: level === 'edit' && row.viewOnly,
            }))}
            disabled={disabled}
            className="w-full sm:w-72"
          />
        </li>
      ))}
    </ul>
  )
}
