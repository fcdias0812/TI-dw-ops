import { KeyRound, MoreHorizontal, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '../../components/ui/Menu'
import { LockToggle } from '../../components/ui/LockToggle'
import { SearchInput } from '../../components/ui/SearchInput'
import { Select } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Table, type Column } from '../../components/ui/Table'
import { Tooltip } from '../../components/ui/Tooltip'
import { useCargos } from '../../data/cargos-context'
import { useUsers, type User } from '../../data/users-context'
import { useI18n } from '../../i18n/context'
import { fill } from '../../lib/fill'
import { DeleteUserDialog } from './DeleteUserDialog'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import { UserFormDialog } from './UserFormDialog'

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; user: User }
  | { kind: 'reset'; user: User }
  | { kind: 'delete'; user: User }
  | null

/** Busca sem diferença de maiúsculas e acentos. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface UsuariosProps {
  /** Cargo com permissão Editar; só Ver = lista sem cadastrar nem alterar. */
  editable: boolean
}

/** Administração › Usuários. */
export function Usuarios({ editable }: UsuariosProps) {
  const { t, lang } = useI18n()
  const { users, setActive, update } = useUsers()
  const { cargos, labelOf } = useCargos()
  const { user: me } = useAuth()
  const u = t.users
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>(null)
  // trava do cargo: vem travada sempre que a tela abre
  const [locked, setLocked] = useState(true)

  const rows = useMemo(() => {
    const q = plain(query.trim())
    return users
      .filter((x) => !q || plain(x.name).includes(q) || plain(x.login).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, lang))
  }, [users, query, lang])

  const close = () => setDialog(null)

  // sem permissão de editar, a coluna Ações nem aparece
  const allColumns: (Column<User> | false)[] = [
    {
      key: 'name',
      header: u.colName,
      kind: 'text',
      render: (x) => (
        <span className="font-medium">
          {x.name}
          {x.id === me?.id && <span className="ml-1.5 text-xs font-normal text-subtle">({t.common.you})</span>}
        </span>
      ),
    },
    { key: 'login', header: u.colLogin, kind: 'code', render: (x) => x.login },
    {
      key: 'role',
      header: u.colRole,
      kind: 'text',
      render: (x) => {
        if (!editable) return labelOf(x.role)
        const isSelf = x.id === me?.id
        const select = (
          <Select
            label={fill(u.roleOf, { name: x.name })}
            value={x.role}
            onChange={(role) => update(x.id, { name: x.name, login: x.login, role })}
            options={cargos.map((c) => ({ value: c.id, label: labelOf(c.id) }))}
            disabled={isSelf || locked}
          />
        )
        // o próprio perfil não muda (evita ficar sem acesso); a dica explica o porquê
        return isSelf ? (
          <Tooltip content={u.selfRole}>
            <span className="inline-flex" tabIndex={0}>
              {select}
            </span>
          </Tooltip>
        ) : (
          select
        )
      },
    },
    {
      key: 'status',
      header: u.colStatus,
      kind: 'status',
      render: (x) => <StatusBadge tone={x.active ? 'success' : 'neutral'} label={x.active ? u.active : u.inactive} />,
    },
    editable && {
      key: 'actions',
      header: t.common.actions,
      kind: 'actions',
      render: (x) => {
        const isSelf = x.id === me?.id
        const label = fill(u.rowActions, { name: x.name })
        return (
          <Menu>
            <Tooltip content={t.common.actions}>
              <MenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={label}>
                  <MoreHorizontal aria-hidden />
                </Button>
              </MenuTrigger>
            </Tooltip>
            <MenuContent>
              <MenuItem icon={<Pencil aria-hidden />} onSelect={() => setDialog({ kind: 'edit', user: x })}>
                {u.edit}
              </MenuItem>
              <MenuItem icon={<KeyRound aria-hidden />} onSelect={() => setDialog({ kind: 'reset', user: x })}>
                {u.resetPassword}
              </MenuItem>
              <MenuItem
                icon={x.active ? <PowerOff aria-hidden /> : <Power aria-hidden />}
                disabled={isSelf}
                onSelect={() => setActive(x.id, !x.active)}
              >
                {x.active ? u.deactivate : u.activate}
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                tone="danger"
                icon={<Trash2 aria-hidden />}
                disabled={isSelf}
                onSelect={() => setDialog({ kind: 'delete', user: x })}
              >
                {u.remove}
              </MenuItem>
              {isSelf && <MenuLabel className="max-w-60 font-normal">{u.selfBlocked}</MenuLabel>}
            </MenuContent>
          </Menu>
        )
      },
    },
  ]
  const columns = allColumns.filter((c): c is Column<User> => c !== false)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          className="w-full max-w-sm"
          label={u.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {editable && (
          <div className="flex flex-wrap gap-2">
            <LockToggle locked={locked} onChange={setLocked} hint={u.lockHint} />
            <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setDialog({ kind: 'create' })}>
              {u.new}
            </Button>
          </div>
        )}
      </div>

      <Table columns={columns} rows={rows} rowKey={(x) => x.id} empty={u.empty} />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        {dialog?.kind === 'create' && <UserFormDialog onDone={close} />}
        {dialog?.kind === 'edit' && <UserFormDialog key={dialog.user.id} user={dialog.user} onDone={close} />}
        {dialog?.kind === 'reset' && <ResetPasswordDialog key={dialog.user.id} user={dialog.user} />}
        {dialog?.kind === 'delete' && <DeleteUserDialog key={dialog.user.id} user={dialog.user} onDone={close} />}
      </Dialog>
    </div>
  )
}
