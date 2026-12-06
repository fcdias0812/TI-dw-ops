import type { ReactNode } from 'react'
import { Button } from './Button'
import { Stopwatch } from './Stopwatch'

export interface TimerItem {
  id: string
  /** O que está sendo cronometrado (ex.: o serial). */
  title: ReactNode
  /** Detalhe embaixo (ex.: marca e modelo). */
  subtitle?: string
  /** Quem começou (ex.: "Começou: Ana"). */
  by?: string
  /** Início (ISO) do que aparece no cronômetro. */
  since: string
  /** Texto do cronômetro para leitores de tela. */
  timerLabel: string
  /** Rótulo do botão Parar para leitores de tela (ex.: "Parar o cronômetro do CV49S93"). */
  stopLabel?: string
}

interface TimerListProps {
  items: TimerItem[]
  /** Texto do botão Parar; sem `onStop` = só consulta (sem botão). */
  stopText: string
  onStop?: (id: string) => void
  /** Texto quando nada está rodando. */
  empty: string
}

/**
 * Cronômetros em andamento: cada linha com o que é, quem começou, o cronômetro
 * (azul claro, contando) e o botão Parar. No celular o botão vai para baixo.
 */
export function TimerList({ items, stopText, onStop, empty }: TimerListProps) {
  if (items.length === 0) return <p className="text-sm text-subtle">{empty}</p>
  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="font-mono text-sm font-semibold break-all text-ink">{item.title}</div>
            {(item.subtitle || item.by) && (
              <div className="text-xs text-subtle">{[item.subtitle, item.by].filter(Boolean).join(' · ')}</div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Stopwatch since={item.since} label={item.timerLabel} />
            {onStop && (
              <Button variant="secondary" size="sm" aria-label={item.stopLabel} onClick={() => onStop(item.id)}>
                {stopText}
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
