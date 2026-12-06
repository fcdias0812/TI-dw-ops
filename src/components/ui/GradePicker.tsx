import { RadioGroup } from 'radix-ui'
import { forwardRef, type ForwardedRef, type ReactElement, type Ref } from 'react'
import { cn } from '../../lib/cn'

interface GradePickerProps<V extends string> {
  value: V | undefined
  onChange: (value: V) => void
  /** Opções na ordem, da melhor para a pior; a tecla 1, 2, 3… escolhe cada uma. */
  options: readonly V[]
  /** Nome do grupo para leitores de tela (ex.: "Grade"). */
  label: string
  /** Mensagem embaixo (ex.: escolha a grade antes de confirmar). */
  error?: string
}

/**
 * Escolha de grade: botões grandes numa grade de 3 colunas, cada um com o número
 * da tecla que o escolhe. A escolhida fica azul. As setas trocam a opção; as teclas
 * numéricas ficam por conta da tela que usa (ex.: janela de gradear).
 * O ref aponta para o grupo; para levar o cursor a ele, foque a opção marcada (ou a primeira).
 */
export const GradePicker = forwardRef(function GradePicker<V extends string>(
  { value, onChange, options, label, error }: GradePickerProps<V>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <div className="flex flex-col gap-1.5">
      <RadioGroup.Root
        ref={ref}
        value={value ?? ''}
        onValueChange={(v) => onChange(v as V)}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        orientation="horizontal"
        loop
        className="grid grid-cols-3 gap-2"
      >
        {options.map((o, i) => (
          <RadioGroup.Item
            key={o}
            value={o}
            className={cn(
              'relative flex h-16 flex-col items-center justify-center rounded-xl border text-ink transition-colors',
              'shadow-card focus-visible:ring-4 focus-visible:ring-primary-soft focus-visible:outline-none',
              'data-[state=unchecked]:bg-surface data-[state=unchecked]:hover:border-primary data-[state=unchecked]:hover:bg-primary-soft',
              error ? 'data-[state=unchecked]:border-danger' : 'data-[state=unchecked]:border-border-strong',
              'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white',
            )}
          >
            <span className="text-xl font-bold">{o}</span>
            <span aria-hidden className="text-xs font-medium opacity-70">
              {i + 1}
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      {error && (
        <p role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      )}
    </div>
  )
}) as <V extends string>(props: GradePickerProps<V> & { ref?: Ref<HTMLDivElement> }) => ReactElement
