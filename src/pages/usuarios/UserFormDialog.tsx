import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { useCargos } from '../../data/cargos-context'
import { useUsers, type User } from '../../data/users-context'
import { useI18n } from '../../i18n/context'

interface UserFormDialogProps {
  /** Sem usuário = cadastro; com usuário = edição. */
  user?: User
  onDone: () => void
}

/**
 * Conteúdo da janela de cadastrar/editar usuário (usar dentro de <Dialog>).
 * Cadastro: nome, login, perfil e senha inicial. Edição: só nome e login
 * (o perfil muda direto na lista).
 */
export function UserFormDialog({ user, onDone }: UserFormDialogProps) {
  const { t } = useI18n()
  const { create, update } = useUsers()
  const { cargos, labelOf } = useCargos()
  const u = t.users
  const [name, setName] = useState(user?.name ?? '')
  const [login, setLogin] = useState(user?.login ?? '')
  const [role, setRole] = useState(user?.role ?? (cargos.some((c) => c.id === 'leitura') ? 'leitura' : cargos[0]?.id ?? ''))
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
    const input = { name, login, role: user ? user.role : role }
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
    <DialogContent title={user ? u.editTitle : u.createTitle} description={user ? u.editDescription : u.formDescription} closeLabel={t.versions.close}>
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
        {!user && (
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-sm font-medium text-ink">
              {u.role}
              <span className="ml-0.5 text-danger">*</span>
            </span>
            <Select
              label={u.role}
              value={role}
              onChange={setRole}
              options={cargos.map((c) => ({ value: c.id, label: labelOf(c.id) }))}
              className="w-full"
            />
          </div>
        )}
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
