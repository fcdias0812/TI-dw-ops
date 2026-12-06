import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RowLink, Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { nameIn, useDevices, type DeviceQuestion } from '../../data/devices-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { DeletePerguntaDialog } from './DeleteDialogs'
import { PerguntaFormDialog } from './PerguntaFormDialog'

type DialogState = { kind: 'create' } | { kind: 'edit'; pergunta: DeviceQuestion } | { kind: 'delete'; pergunta: DeviceQuestion } | null

/** Busca sem diferença de maiúsculas e acentos. */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Aba Perguntas: as perguntas de Sim ou Não, na ordem em que aparecem na
 * conferência (Subir/Descer muda a ordem). Por isso a lista não se ordena por coluna.
 */
export function Perguntas({ editable }: { editable: boolean }) {
  const { t, lang, formatNumber } = useI18n()
  const { types, questions, moveQuestion } = useDevices()
  const p = t.dispositivos
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>(null)
  const close = () => setDialog(null)
  const text = (q: DeviceQuestion) => nameIn(q.text, lang)

  const rows = useMemo(() => {
    const q = plain(query.trim())
    return questions.filter((x) => !q || Object.values(x.text).some((n) => n && plain(n).includes(q)))
  }, [questions, query])

  const allColumns: (Column<DeviceQuestion> | false)[] = [
    {
      key: 'order',
      header: p.colOrder,
      kind: 'number',
      render: (x) => formatNumber(questions.indexOf(x) + 1),
    },
    {
      key: 'text',
      header: p.colQuestion,
      kind: 'text',
      // largura mínima: no tablet a pergunta não fica espremida (a tabela rola para o lado)
      render: (x) => (
        <span className="block min-w-56">
          {editable ? (
            <RowLink label={fill(p.editQuestion, { name: text(x) })} onClick={() => setDialog({ kind: 'edit', pergunta: x })}>
              {text(x)}
            </RowLink>
          ) : (
            <span className="font-medium">{text(x)}</span>
          )}
        </span>
      ),
    },
    {
      key: 'dependsOn',
      header: p.colDependsOn,
      kind: 'text',
      render: (x) => {
        const parent = x.dependsOn && questions.find((q) => q.id === x.dependsOn!.questionId)
        return parent ? (
          <span className="block min-w-40 text-muted">
            {fill(p.dependsOnItem, { question: text(parent), answer: x.dependsOn!.when ? t.common.yes : t.common.no })}
          </span>
        ) : (
          <span className="text-subtle">{p.always}</span>
        )
      },
    },
    {
      key: 'block',
      header: p.colBlock,
      kind: 'status',
      render: (x) => (x.block ? <StatusBadge tone="warning" label={nameIn(x.block, lang)} /> : <span className="text-subtle">—</span>),
    },
    {
      key: 'component',
      header: p.colComponent,
      kind: 'text',
      render: (x) => (x.component ? nameIn(x.component, lang) : <span className="text-subtle">—</span>),
    },
    {
      key: 'usedIn',
      header: p.colUsedIn,
      kind: 'text',
      render: (x) => {
        const used = types.filter((tp) => tp.questions.includes(x.id)).map((tp) => nameIn(tp.name, lang))
        return used.length === 0 ? (
          <span className="text-subtle">{p.usedInNone}</span>
        ) : (
          <span className="block min-w-40 text-muted">{used.join(', ')}</span>
        )
      },
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => {
        const index = questions.indexOf(x)
        return (
          <Menu>
            <Tooltip content={t.common.actions}>
              <MenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={fill(p.questionActions, { name: text(x) })}>
                  <MoreHorizontal aria-hidden />
                </Button>
              </MenuTrigger>
            </Tooltip>
            <MenuContent>
              <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', pergunta: x })}>
                {p.edit}
              </MenuItem>
              {index > 0 && (
                <MenuItem icon={<ArrowUp aria-hidden />} onSelect={() => moveQuestion(x.id, -1)}>
                  {p.moveUp}
                </MenuItem>
              )}
              {index < questions.length - 1 && (
                <MenuItem icon={<ArrowDown aria-hidden />} onSelect={() => moveQuestion(x.id, 1)}>
                  {p.moveDown}
                </MenuItem>
              )}
              <MenuSeparator />
              <MenuItem tone="danger" icon={<Trash2 aria-hidden />} onSelect={() => setDialog({ kind: 'delete', pergunta: x })}>
                {p.remove}
              </MenuItem>
            </MenuContent>
          </Menu>
        )
      },
    },
  ]
  const columns = allColumns.filter((col): col is Column<DeviceQuestion> => col !== false)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput className="w-full max-w-sm" label={p.searchQuestions} value={query} onChange={(e) => setQuery(e.target.value)} />
        {editable && (
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
            {p.newQuestion}
          </Button>
        )}
      </div>
      <p className="text-sm text-muted">{p.orderNote}</p>

      <Table
        columns={columns}
        rows={rows}
        rowKey={(x) => x.id}
        empty={p.questionsEmpty}
        onRowClick={editable ? (x) => setDialog({ kind: 'edit', pergunta: x }) : undefined}
      />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <PerguntaFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <PerguntaFormDialog key={dialog.pergunta.id} pergunta={dialog.pergunta} onDone={close} />}
        {dialog?.kind === 'delete' && <DeletePerguntaDialog key={dialog.pergunta.id} pergunta={dialog.pergunta} onDone={close} />}
      </Dialog>
    </div>
  )
}
