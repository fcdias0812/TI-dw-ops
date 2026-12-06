import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DialogClose, DialogContent, DialogFooter } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Select } from '../../components/ui/Select'
import { useClientes, type Cliente } from '../../data/clientes-context'
import { useI18n } from '../../i18n/context'

interface ClienteFormDialogProps {
  /** Sem cliente = cadastro (nome + categoria); com cliente = edição (só o nome). */
  cliente?: Cliente
  onDone: () => void
}

/** Conteúdo da janela de cadastrar/editar cliente (usar dentro de <Dialog>). */
export function ClienteFormDialog({ cliente, onDone }: ClienteFormDialogProps) {
  const { t } = useI18n()
  const { categories, categoryLabel, create, rename } = useClientes()
  const c = t.clientes
  const [name, setName] = useState(cliente?.name ?? '')
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [submitted, setSubmitted] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setNameTaken(false)
    if (!name.trim()) return
    const result = cliente ? rename(cliente.id, name) : create({ name, categoryId })
    if (!result.ok) {
      if (result.error === 'nameTaken') setNameTaken(true)
      return
    }
    onDone()
  }

  return (
    <DialogContent
      title={cliente ? c.editTitle : c.createTitle}
      description={cliente ? c.editDescription : c.createDescription}
      closeLabel={t.versions.close}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <Field
          label={c.name}
          placeholder={c.namePlaceholder}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameTaken(false)
          }}
          error={nameTaken ? c.nameTaken : submitted && !name.trim() ? c.required : undefined}
          required
          autoFocus
        />
        {!cliente && (
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-sm font-medium text-ink">
              {c.category}
              <span className="ml-0.5 text-danger">*</span>
            </span>
            <Select
              label={c.category}
              value={categoryId}
              onChange={setCategoryId}
              options={categories.map((cat) => ({ value: cat.id, label: categoryLabel(cat.id) }))}
              className="w-full"
            />
          </div>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t.common.cancel}</Button>
          </DialogClose>
          <Button type="submit">{cliente ? c.save : c.create}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
