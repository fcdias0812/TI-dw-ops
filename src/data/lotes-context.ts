import { createContext, useContext } from 'react'

/** Período em que uma pessoa foi responsável pelo lote. */
export interface ResponsiblePeriod {
  userId: string
  /** Nome na hora da troca (vale se a pessoa for renomeada depois). */
  userName: string
  /** Início (ISO, data e hora). */
  from: string
  /** Fim (ISO). Sem fim = responsável atual. */
  to?: string
}

/** Lote que chegou na empresa (Operação › Lotes). */
export interface Lote {
  id: string
  /** Código digitado; não repete (sem diferença de maiúsculas, acentos e espaços nas pontas). */
  code: string
  clienteId: string
  /** Só o dia, no formato AAAA-MM-DD. */
  arrivalDate: string
  createdAt: string
  /** Do mais antigo ao atual; o último (sem `to`) é o responsável de agora. */
  responsibles: ResponsiblePeriod[]
}

/** Data de chegada mais antiga aceita (evita ano digitado pela metade, ex.: 0202). */
export const MIN_ARRIVAL_DATE = '2000-01-01'

export interface LoteInput {
  code: string
  clienteId: string
  /** AAAA-MM-DD, de MIN_ARRIVAL_DATE até hoje. */
  arrivalDate: string
}

/**
 * codeTaken = código já usado em outro lote; invalidClient = cliente não existe
 * (ou está inativo, num lote novo); invalidUser = usuário não existe ou está inativo;
 * invalidDate = data inválida ou no futuro; sameResponsible = já é o responsável.
 */
export type LoteError = 'codeTaken' | 'notFound' | 'invalidClient' | 'invalidUser' | 'invalidDate' | 'sameResponsible'

export type LoteResult<T = void> = { ok: true; value: T } | { ok: false; error: LoteError }

export interface LotesValue {
  lotes: Lote[]
  /** Cadastra o lote; o período do responsável começa agora. */
  create: (input: LoteInput & { responsibleId: string }) => LoteResult<Lote>
  /** Código, cliente e data de chegada (o responsável muda em `setResponsible`). */
  update: (id: string, input: LoteInput) => LoteResult
  /** Fecha agora o período do responsável atual e abre o do novo. */
  setResponsible: (id: string, userId: string) => LoteResult
}

export const LotesContext = createContext<LotesValue | null>(null)

export function useLotes() {
  const value = useContext(LotesContext)
  if (!value) throw new Error('useLotes precisa estar dentro de <LotesProvider>')
  return value
}

/** Responsável de agora (último período, ainda aberto). */
export function currentResponsible(lote: Lote): ResponsiblePeriod | undefined {
  const last = lote.responsibles[lote.responsibles.length - 1]
  return last && !last.to ? last : undefined
}

/** Data AAAA-MM-DD como Date ao meio-dia UTC: o dia não muda com o fuso ao formatar. */
export function dateOnly(value: string) {
  return new Date(`${value}T12:00:00Z`)
}
