import { createElement, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context'
import { AccessMatrix } from '../../components/ui/AccessMatrix'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/CheckList'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { PERMISSION_MODULES, type PageId } from '../../config/navigation'
import { ADMIN_CARGO, CARGO_ACTIONS, type Access, type CargoAction } from '../../config/permissions'
import { useCargos, type Cargo } from '../../data/cargos-context'
import { useI18n } from '../../i18n/context'

interface CargoFormDialogProps {
  /** Sem cargo = cadastro; com cargo = edição (ou consulta, se readOnly). */
  cargo?: Cargo
  /** Cargo do usuário só com permissão Ver: mostra tudo sem deixar mudar. */
  readOnly?: boolean
  onDone: () => void
}

/** Conteúdo da janela de cadastrar/editar cargo (usar dentro de <Dialog>). */
export function CargoFormDialog({ cargo, readOnly = false, onDone }: CargoFormDialogProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { create, update, labelOf, accessOf, can } = useCargos()
  const c = t.cargos
  const isAdmin = cargo?.id === ADMIN_CARGO
  const isOwn = cargo !== undefined && cargo.id === user?.role
  // Administrador e o próprio cargo: permissões travadas (ninguém fica sem acesso)
  const locked = readOnly || isAdmin || isOwn

  const [name, setName] = useState(cargo ? labelOf(cargo.id) : '')
  const [permissions, setPermissions] = useState<Partial<Record<PageId, Access>>>(() =>
    cargo ? Object.fromEntries(PERMISSION_MODULES.map((m) => [m.id, accessOf(cargo.id, m.id)])) : {},
  )
  const [actions, setActions] = useState<Partial<Record<CargoAction, boolean>>>(() =>
    cargo ? Object.fromEntries(CARGO_ACTIONS.map((a) => [a, can(cargo.id, a)])) : {},
  )
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name.trim()) return
    const input = { name, permissions, actions }
    const result = cargo ? update(cargo.id, input) : create(input)
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  const title = readOnly ? c.viewTitle : cargo ? c.editTitle : c.createTitle

  return (
    <DialogContent title={title} description={c.formDescription} closeLabel={c.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <Field
          label={c.name}
          placeholder={c.namePlaceholder}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameTaken(false)
          }}
          error={nameTaken ? c.nameTaken : submitted && !name.trim() ? t.users.required : undefined}
          disabled={readOnly}
          required={!readOnly}
          autoFocus={!readOnly}
        />

        <div className="flex flex-col gap-2">
          <div>
            <p className="text-sm font-medium text-ink">{c.permissions}</p>
            <p className="text-xs text-subtle">{c.permissionsHint}</p>
          </div>
          {isAdmin && <Alert tone="info">{c.adminLocked}</Alert>}
          {!isAdmin && isOwn && !readOnly && <Alert tone="info">{c.selfLocked}</Alert>}
          <AccessMatrix<PageId>
            rows={PERMISSION_MODULES.map((m) => ({
              id: m.id,
              label: t.pages[m.id].title,
              icon: createElement(m.icon, { 'aria-hidden': true }),
              viewOnly: m.permission === 'view',
            }))}
            value={permissions}
            onChange={(id, access) => setPermissions((prev) => ({ ...prev, [id]: access }))}
            disabled={locked}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div>
            <p className="text-sm font-medium text-ink">{c.actionsTitle}</p>
            <p className="text-xs text-subtle">{c.actionsHint}</p>
          </div>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {CARGO_ACTIONS.map((a) => (
              <li key={a} className="px-4 py-3">
                <Checkbox
                  checked={!!actions[a]}
                  onChange={(on) => setActions((prev) => ({ ...prev, [a]: on }))}
                  label={c.actions[a].title}
                  description={c.actions[a].description}
                  disabled={locked}
                />
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter>
          {readOnly ? (
            <DialogClose asChild>
              <Button variant="secondary">{c.close}</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="secondary">{t.common.cancel}</Button>
              </DialogClose>
              <Button type="submit">{cargo ? c.save : c.create}</Button>
            </>
          )}
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
