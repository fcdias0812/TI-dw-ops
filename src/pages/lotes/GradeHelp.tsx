import { HelpPopover } from '../../components/ui/HelpPopover'
import { ReferenceTable } from '../../components/ui/ReferenceTable'
import { GRADES, RESALE_GRADES } from '../../config/processing'
import { useI18n } from '../../i18n/context'

/** "?" ao lado da escolha de grade: a tabela do que cada grade quer dizer (estético, funcional e destino). */
export function GradeHelp() {
  const { t } = useI18n()
  const h = t.gradeHelp
  return (
    <HelpPopover label={h.open} title={h.title}>
      <ReferenceTable
        columns={[h.colGrade, h.colLook, h.colFunction, h.colDestination]}
        rows={GRADES.map((g) => ({
          id: g,
          cells: [g, h.rows[g].look, h.rows[g].function, RESALE_GRADES.includes(g) ? h.resale : h.b2b],
        }))}
      />
    </HelpPopover>
  )
}
