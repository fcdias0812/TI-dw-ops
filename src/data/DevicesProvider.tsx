import { useMemo, useState, type ReactNode } from 'react'
import { useI18n } from '../i18n/context'
import { usePersistentState } from '../lib/use-persistent-state'
import { useAudit, type AuditChange, type AuditValue } from './audit-context'
import {
  DevicesContext,
  makesCycle,
  nameIn,
  normalizeFields,
  type DeviceQuestion,
  type DeviceQuestionInput,
  type DeviceType,
  type DevicesValue,
  type LocalizedName,
} from './devices-context'
import { SEED_QUESTIONS, SEED_TYPES, upgradeStoredDevices } from './seed-devices'

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()

/** Nome sem espaços nas pontas; idioma vazio sai (aparece o português). */
function cleanName(name: LocalizedName): LocalizedName {
  const out: LocalizedName = { 'pt-BR': name['pt-BR'].trim() }
  if (name.en?.trim()) out.en = name.en.trim()
  if (name['zh-TW']?.trim()) out['zh-TW'] = name['zh-TW'].trim()
  return out
}

const sameName = (a: LocalizedName | undefined, b: LocalizedName | undefined) =>
  (a?.['pt-BR'] ?? '') === (b?.['pt-BR'] ?? '') && (a?.en ?? '') === (b?.en ?? '') && (a?.['zh-TW'] ?? '') === (b?.['zh-TW'] ?? '')

const names = (v: LocalizedName): AuditValue => ({ t: 'names', v })

/**
 * PROTÓTIPO: dispositivos e perguntas guardados no navegador (localStorage).
 * Quando houver servidor, só este arquivo muda. Toda mudança vai para a auditoria.
 * Os equipamentos conferidos ficam no LotesProvider, que troca typeInUse e
 * questionInUse para olhar também os lotes.
 */
export function DevicesProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n()
  const { record } = useAudit()
  // antes de ler: leva o que está gravado para o padrão atual (uma vez)
  useState(upgradeStoredDevices)
  const [types, setTypes] = usePersistentState<DeviceType[]>('dwops.deviceTypes', SEED_TYPES)
  const [questions, setQuestions] = usePersistentState<DeviceQuestion[]>('dwops.deviceQuestions', SEED_QUESTIONS)

  const value = useMemo<DevicesValue>(() => {
    const findType = (id: string) => types.find((t) => t.id === id)
    const findQuestion = (id: string) => questions.find((q) => q.id === id)
    const typeName = (id: string) => nameIn(findType(id)?.name, lang) || id
    const questionText = (id: string) => nameIn(findQuestion(id)?.text, lang) || id
    const typeTaken = (pt: string, exceptId?: string) => types.some((t) => t.id !== exceptId && plain(t.name['pt-BR']) === plain(pt))
    const questionTaken = (pt: string, exceptId?: string) =>
      questions.some((q) => q.id !== exceptId && plain(q.text['pt-BR']) === plain(pt))
    // perguntas na ordem da lista, como nomes (para a auditoria)
    const questionNames = (ids: string[]) => questions.filter((q) => ids.includes(q.id)).map((q) => q.text)
    const dependsValue = (dep: DeviceQuestion['dependsOn']): AuditValue | undefined => {
      const q = dep && findQuestion(dep.questionId)
      return q && dep ? { t: 'dependsOn', question: q.text, when: dep.when } : undefined
    }

    function validQuestion(input: DeviceQuestionInput, exceptId?: string) {
      if (!input.text['pt-BR'].trim()) return 'invalid' as const
      if (input.block && !input.block['pt-BR'].trim()) return 'invalid' as const
      if (input.component && (!input.component['pt-BR'].trim() || input.block)) return 'invalid' as const
      if (questionTaken(input.text['pt-BR'], exceptId)) return 'nameTaken' as const
      if (input.dependsOn && !findQuestion(input.dependsOn.questionId)) return 'invalid' as const
      if (exceptId && makesCycle(questions, exceptId, input.dependsOn?.questionId)) return 'cycle' as const
      return null
    }

    const cleanQuestion = (input: DeviceQuestionInput): Omit<DeviceQuestion, 'id'> => ({
      text: cleanName(input.text),
      ...(input.dependsOn ? { dependsOn: { ...input.dependsOn } } : {}),
      ...(input.block ? { block: cleanName(input.block) } : {}),
      ...(input.component ? { component: cleanName(input.component) } : {}),
    })

    return {
      types,
      questions,
      typeName,
      questionText,

      createType(input) {
        if (!input.name['pt-BR'].trim()) return { ok: false, error: 'invalid' }
        if (typeTaken(input.name['pt-BR'])) return { ok: false, error: 'nameTaken' }
        const type: DeviceType = {
          id: crypto.randomUUID(),
          name: cleanName(input.name),
          fields: normalizeFields(input.fields),
          questions: input.questions.filter((id) => findQuestion(id)),
          active: true,
        }
        setTypes((prev) => [...prev, type])
        record({
          where: 'dispositivos',
          action: 'deviceTypeCreate',
          target: type.name['pt-BR'],
          changes: [
            { field: 'name', after: names(type.name) },
            { field: 'deviceFields', after: { t: 'deviceFields', v: type.fields } },
            { field: 'questions', after: { t: 'namesList', v: questionNames(type.questions) } },
          ],
        })
        return { ok: true, value: type }
      },

      updateType(id, input) {
        const current = findType(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (!input.name['pt-BR'].trim()) return { ok: false, error: 'invalid' }
        if (typeTaken(input.name['pt-BR'], id)) return { ok: false, error: 'nameTaken' }
        const next: DeviceType = {
          ...current,
          name: cleanName(input.name),
          fields: normalizeFields(input.fields),
          questions: input.questions.filter((q) => findQuestion(q)),
        }
        const changes: AuditChange[] = []
        if (!sameName(current.name, next.name)) changes.push({ field: 'name', before: names(current.name), after: names(next.name) })
        if (current.fields.join() !== next.fields.join()) {
          changes.push({
            field: 'deviceFields',
            before: { t: 'deviceFields', v: current.fields },
            after: { t: 'deviceFields', v: next.fields },
          })
        }
        const qb = questionNames(current.questions)
        const qa = questionNames(next.questions)
        if (JSON.stringify(qb) !== JSON.stringify(qa)) {
          changes.push({ field: 'questions', before: { t: 'namesList', v: qb }, after: { t: 'namesList', v: qa } })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setTypes((prev) => prev.map((t) => (t.id === id ? next : t)))
        record({ where: 'dispositivos', action: 'deviceTypeUpdate', target: current.name['pt-BR'], changes })
        return { ok: true, value: undefined }
      },

      setTypeActive(id, active) {
        const current = findType(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (current.active === active) return { ok: true, value: undefined }
        setTypes((prev) => prev.map((t) => (t.id === id ? { ...t, active } : t)))
        record({
          where: 'dispositivos',
          action: active ? 'deviceTypeActivate' : 'deviceTypeDeactivate',
          target: current.name['pt-BR'],
          changes: [{ field: 'status', before: { t: 'active', v: current.active }, after: { t: 'active', v: active } }],
        })
        return { ok: true, value: undefined }
      },

      // os lotes ficam num provedor de dentro: o LotesProvider troca estas conferências
      typeInUse: () => false,
      questionInUse: (id) => questions.some((q) => q.dependsOn?.questionId === id),

      removeType(id) {
        const current = findType(id)
        if (!current) return { ok: false, error: 'notFound' }
        setTypes((prev) => prev.filter((t) => t.id !== id))
        record({
          where: 'dispositivos',
          action: 'deviceTypeDelete',
          target: current.name['pt-BR'],
          changes: [
            { field: 'name', before: names(current.name) },
            { field: 'deviceFields', before: { t: 'deviceFields', v: current.fields } },
            { field: 'questions', before: { t: 'namesList', v: questionNames(current.questions) } },
          ],
        })
        return { ok: true, value: undefined }
      },

      createQuestion(input) {
        const error = validQuestion(input)
        if (error) return { ok: false, error }
        const question: DeviceQuestion = { id: crypto.randomUUID(), ...cleanQuestion(input) }
        setQuestions((prev) => [...prev, question])
        const changes: AuditChange[] = [{ field: 'questionText', after: names(question.text) }]
        const dep = dependsValue(question.dependsOn)
        if (dep) changes.push({ field: 'dependsOn', after: dep })
        if (question.block) changes.push({ field: 'block', after: names(question.block) })
        if (question.component) changes.push({ field: 'component', after: names(question.component) })
        record({ where: 'dispositivos', action: 'questionCreate', target: question.text['pt-BR'], changes })
        return { ok: true, value: question }
      },

      updateQuestion(id, input) {
        const current = findQuestion(id)
        if (!current) return { ok: false, error: 'notFound' }
        const error = validQuestion(input, id)
        if (error) return { ok: false, error }
        const next: DeviceQuestion = { id, ...cleanQuestion(input) }
        const changes: AuditChange[] = []
        if (!sameName(current.text, next.text))
          changes.push({ field: 'questionText', before: names(current.text), after: names(next.text) })
        const db = current.dependsOn
        const da = next.dependsOn
        if (db?.questionId !== da?.questionId || db?.when !== da?.when) {
          changes.push({ field: 'dependsOn', before: dependsValue(db), after: dependsValue(da) })
        }
        if (!sameName(current.block, next.block)) {
          changes.push({
            field: 'block',
            before: current.block ? names(current.block) : undefined,
            after: next.block ? names(next.block) : undefined,
          })
        }
        if (!sameName(current.component, next.component)) {
          changes.push({
            field: 'component',
            before: current.component ? names(current.component) : undefined,
            after: next.component ? names(next.component) : undefined,
          })
        }
        if (changes.length === 0) return { ok: true, value: undefined }
        setQuestions((prev) => prev.map((q) => (q.id === id ? next : q)))
        record({ where: 'dispositivos', action: 'questionUpdate', target: current.text['pt-BR'], changes })
        return { ok: true, value: undefined }
      },

      moveQuestion(id, step) {
        const from = questions.findIndex((q) => q.id === id)
        const to = from + step
        if (from < 0) return { ok: false, error: 'notFound' }
        if (to < 0 || to >= questions.length) return { ok: true, value: undefined }
        const next = [...questions]
        const [item] = next.splice(from, 1)
        next.splice(to, 0, item)
        setQuestions(next)
        record({
          where: 'dispositivos',
          action: 'questionMove',
          target: item.text['pt-BR'],
          changes: [{ field: 'position', before: { t: 'text', v: String(from + 1) }, after: { t: 'text', v: String(to + 1) } }],
        })
        return { ok: true, value: undefined }
      },

      removeQuestion(id) {
        const current = findQuestion(id)
        if (!current) return { ok: false, error: 'notFound' }
        if (questions.some((q) => q.dependsOn?.questionId === id)) return { ok: false, error: 'inUse' }
        // sai também das categorias que a pediam
        const usedBy = types.filter((t) => t.questions.includes(id))
        setQuestions((prev) => prev.filter((q) => q.id !== id))
        if (usedBy.length > 0) setTypes((prev) => prev.map((t) => ({ ...t, questions: t.questions.filter((q) => q !== id) })))
        const changes: AuditChange[] = [{ field: 'questionText', before: names(current.text) }]
        if (current.block) changes.push({ field: 'block', before: names(current.block) })
        if (current.component) changes.push({ field: 'component', before: names(current.component) })
        if (usedBy.length > 0) changes.push({ field: 'deviceCategory', before: { t: 'namesList', v: usedBy.map((t) => t.name) } })
        record({ where: 'dispositivos', action: 'questionDelete', target: current.text['pt-BR'], changes })
        return { ok: true, value: undefined }
      },
    }
  }, [types, questions, setTypes, setQuestions, record, lang])

  return <DevicesContext.Provider value={value}>{children}</DevicesContext.Provider>
}
