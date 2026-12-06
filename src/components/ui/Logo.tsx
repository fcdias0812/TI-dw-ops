import { useTheme } from '../../theme/context'
import { cn } from '../../lib/cn'

/**
 * Logo da empresa. Regra de uso (ver Guia visual › Logo):
 *   completo → logo inteiro; escolhe sozinho colorido (tema claro) ou branco (tema escuro)
 *   colorido → fundo claro
 *   branco   → fundo escuro
 *   simbolo  → espaço pequeno (menu lateral, aba)
 * Nunca esticar, recolorir ou aplicar efeitos.
 */
export type LogoVariant = 'completo' | 'colorido' | 'branco' | 'simbolo'

const sources = {
  colorido: '/brand/logo.png',
  branco: '/brand/logo-branco.png',
  simbolo: '/brand/simbolo-180.png',
}

interface LogoProps {
  variant?: LogoVariant
  className?: string
}

export function Logo({ variant = 'completo', className }: LogoProps) {
  const { resolved } = useTheme()
  const file = variant === 'completo' ? (resolved === 'dark' ? 'branco' : 'colorido') : variant
  return (
    <img
      src={sources[file]}
      alt="Re-Teck"
      draggable={false}
      className={cn('w-auto object-contain select-none', className)}
    />
  )
}
