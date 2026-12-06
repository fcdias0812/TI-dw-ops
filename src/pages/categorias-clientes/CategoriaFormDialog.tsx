import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { useClientes, type ClientCategory } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'

/** Janela "Editar categoria": só o nome (usar dentro de <Dialog>). */
export function CategoriaFormDialog({ category, onDone }: { category: ClientCategory; onDone: () => void }) {
  const { t } = useI18n()
  const { categoryLabel, renameCategory } = useClientes()
  const c = t.categoriasClientes
  const [name, setName] = useState(categoryLabel(category.id))
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name.trim()) return
    const result = renameCategory(category.id, name)
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent title={c.editTitle} description={c.editDescription} closeLabel={t.versions.close}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <Field
          label={c.name}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameTaken(false)
          }}
          error={nameTaken ? c.nameTaken : submitted && !name.trim() ? t.clientes.required : undefined}
          required
          autoFocus
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{c.save}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
