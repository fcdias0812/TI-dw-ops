import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { ROLES, type Role } from '../../config/permissions'
import { useUsers, type User } from '../../data/users-context'
import { useI18n } from '../../i18n/context'

interface UserFormDialogProps {
  /** Sem usuário = cadastro; com usuário = edição. */
  user?: User
  /** O usuário editado é quem está conectado (não pode mudar o próprio perfil). */
  isSelf: boolean
  onDone: () => void
}

/** Conteúdo da janela de cadastrar/editar usuário (usar dentro de <Dialog>). */
export function UserFormDialog({ user, isSelf, onDone }: UserFormDialogProps) {
  const { t } = useI18n()
  const { create, update } = useUsers()
  const u = t.users
  const [name, setName] = useState(user?.name ?? '')
  const [login, setLogin] = useState(user?.login ?? '')
  const [role, setRole] = useState<Role>(user?.role ?? 'leitura')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loginTaken, setLoginTaken] = useState(false)
  const [saving, setSaving] = useState(false)

  const missing = {
    name: !name.trim(),
    login: !login.trim(),
    password: !user && !password,
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setLoginTaken(false)
    if (missing.name || missing.login || missing.password) return
    setSaving(true)
    const input = { name, login, role: isSelf && user ? user.role : role }
    const result = user ? update(user.id, input) : await create(input, password)
    setSaving(false)
    if (!result.ok) {
      if (result.error === 'loginTaken') setLoginTaken(true)
      return
    }
    onDone()
  }

  const req = (isMissing: boolean) => (submitted && isMissing ? u.required : undefined)

  return (
    <DialogContent title={user ? u.editTitle : u.createTitle} description={u.formDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <Field
          label={u.name}
          placeholder={u.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={req(missing.name)}
          required
          autoFocus
        />
        <Field
          label={u.login}
          placeholder={u.loginPlaceholder}
          hint={u.loginHint}
          type="text"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={login}
          onChange={(e) => {
            setLogin(e.target.value)
            setLoginTaken(false)
          }}
          error={loginTaken ? u.loginTaken : req(missing.login)}
          required
        />
        <div className="flex flex-col gap-1.5">
          <span id="role-label" className="text-sm font-medium text-ink">
            {u.role}
            <span className="ml-0.5 text-danger">*</span>
          </span>
          <div className={isSelf ? 'pointer-events-none opacity-50' : undefined} aria-disabled={isSelf || undefined}>
            <SegmentedControl<Role>
              label={u.role}
              value={role}
              onChange={setRole}
              options={ROLES.map((r) => ({ value: r, label: t.roles[r] }))}
              className="w-full"
            />
          </div>
          {isSelf && <p className="text-xs text-subtle">{u.selfRole}</p>}
        </div>
        {!user && (
          <Field
            label={u.password}
            hint={u.passwordHint}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={req(missing.password)}
            required
          />
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit" disabled={saving}>
            {user ? u.save : u.create}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
