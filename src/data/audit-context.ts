import { createContext, useContext } from 'react'
import type { DeviceField, DeviceFlag } from '../config/devices'
import type { ProcessingStage } from '../config/processing'
import type { SheetData } from '../config/sheets'
import type { StockDestination, StockStatus } from '../config/stock'
import type { Language } from '../i18n/context'
import type { HolidayRule, VacationRule } from '../lib/business-time'
import type { PageId } from '../config/navigation'
import type { Access, BuiltinCargo, CargoAction } from '../config/permissions'
import type { BuiltinCategory } from './clientes-context'
import type { LocalizedName } from './devices-context'
import type { GlobalMode, HolidayScope, SlaTarget } from './sla-context'

/**
 * AUDITORIA — tudo o que alguém faz no sistema fica registrado aqui:
 * quando, quem, onde e o que mudou (antes → depois).
 * Os registros nunca são alterados nem apagados pelas telas.
 * Cada ação nova do sistema (módulos futuros) precisa chamar `record`.
 */
export type AuditAction =
  | 'login'
  | 'logout'
  | 'userCreate'
  | 'userUpdate'
  | 'userRole'
  | 'userActivate'
  | 'userDeactivate'
  | 'userResetPassword'
  | 'userDelete'
  | 'cargoCreate'
  | 'cargoUpdate'
  | 'clientCreate'
  | 'clientUpdate'
  | 'clientCategory'
  | 'clientActivate'
  | 'clientDeactivate'
  | 'clientDelete'
  | 'categoryUpdate'
  /** Planilha do Estoque (modelo, colunas e categorias de dispositivo). */
  | 'stockSheetUpdate'
  | 'lotCreate'
  | 'lotUpdate'
  | 'lotResponsible'
  | 'deviceCheckIn'
  | 'deviceUpdate'
  | 'deviceDelete'
  | 'docImport'
  | 'validationImport'
  | 'docAssign'
  | 'docDelete'
  | 'deviceTypeCreate'
  | 'deviceTypeUpdate'
  | 'deviceTypeActivate'
  | 'deviceTypeDeactivate'
  | 'deviceTypeDelete'
  | 'questionCreate'
  | 'questionUpdate'
  | 'questionMove'
  | 'questionDelete'
  | 'slaTargets'
  | 'slaSchedule'
  | 'holidayCreate'
  | 'holidayUpdate'
  | 'holidayDelete'
  | 'vacationCreate'
  | 'vacationUpdate'
  | 'vacationDelete'
  | 'lotStageAdvance'
  | 'lotStageReturn'
  | 'lotFinish'
  | 'osInstall'
  | 'deviceGrade'
  | 'deviceTimerStart'
  | 'deviceTimerStop'
  | 'devicePhoto'
  /** Estoque (Operação › Estoque). */
  | 'palletCreate'
  | 'stockEntryCreate'
  | 'stockEntryUpdate'
  | 'stockMove'
  | 'stockReserve'
  | 'stockUnreserve'
  | 'stockExit'

/** Onde a ação foi feita: o módulo, ou "sessao" para entrar/sair. */
export type AuditWhere = PageId | 'sessao'

/** Campo que mudou: dado do usuário/cargo, ou a permissão de um módulo ("perm:<módulo>"). */
export type AuditField =
  | 'name'
  | 'login'
  | 'cargo'
  | 'category'
  | 'status'
  | 'password'
  | 'template'
  | 'workSheet'
  | 'headerRow'
  | 'presets'
  /** O que vai em cada coluna da planilha. */
  | 'mapping'
  /** Categorias de dispositivo que entram na planilha do Estoque. */
  | 'sheetDevices'
  | 'code'
  | 'client'
  | 'arrivalDate'
  | 'responsible'
  | 'spreadsheet'
  | 'receiveTypes'
  | 'deviceCategory'
  | 'oQueE'
  | 'imei'
  | 'serial'
  | 'patrimonio'
  | 'marca'
  | 'modelo'
  | 'situation'
  | 'checks'
  | 'questionText'
  | 'deviceFields'
  | 'questions'
  | 'dependsOn'
  | 'block'
  /** Componente da pergunta (ex.: SSD). */
  | 'component'
  | 'position'
  | 'globalTarget'
  | 'workDays'
  | 'workHours'
  | 'breaks'
  | 'holidayScope'
  | 'when'
  | 'stage'
  | 'note'
  /** Etapas por onde o lote passa (ou o padrão da categoria). */
  | 'stages'
  | 'document'
  | 'validationDocument'
  /** Resultado da instalação do SO do lote. */
  | 'osInstall'
  /** Grade do equipamento (serial: grade). */
  | 'grade'
  /** Cronômetro do equipamento numa etapa. */
  | 'timer'
  /** Foto do equipamento (etapa Fotos). */
  | 'photo'
  /** Estoque: pallet onde o item está, situação (com o destino da saída), quantidade e dia da entrada. */
  | 'pallet'
  | 'stockStatus'
  | 'quantity'
  | 'entryDate'
  | `perm:${PageId}`
  /** Permissão especial do cargo (ex.: mudar a etapa do lote). */
  | `act:${CargoAction}`
  /** Meta de uma etapa do lote. */
  | `sla:${ProcessingStage}`

/** Uma coluna da planilha e o que vai nela (idioma, quando é traduzido). */
export type MappingItem = { column: string; data: SheetData; lang?: Language }

/** Valor guardado como estava na hora (a tela traduz). Senhas nunca são guardadas. */
export type AuditValue =
  | { t: 'text'; v: string }
  | { t: 'cargo'; name: string | null; builtin?: BuiltinCargo }
  | { t: 'category'; name: string | null; builtin?: BuiltinCategory }
  | { t: 'active'; v: boolean }
  | { t: 'access'; v: Access }
  /** Permissão especial: pode ou não pode. */
  | { t: 'allowed'; v: boolean }
  | { t: 'password'; v: 'old' | 'new' }
  /** Pré-sets em ordem: nome e as letras das colunas (número = registro antigo, só a quantidade), etapa e o que vai em cada coluna. */
  | { t: 'presets'; v: { name: string; columns: string[] | number; stage?: ProcessingStage; mapping?: MappingItem[] }[] }
  /** O que vai em cada coluna da planilha (ex.: A = Serial). */
  | { t: 'mapping'; v: MappingItem[] }
  /** Arquivo importado: nome e quando (mesmo nome reimportado continua dando para distinguir). */
  | { t: 'file'; name: string; at: string }
  /** Só o dia (AAAA-MM-DD), ex.: data de chegada do lote. */
  | { t: 'date'; v: string }
  /** Lista de textos (ex.: tipos escolhidos para recebimento). */
  | { t: 'list'; v: string[] }
  /** Categoria do equipamento (nome como estava; registros antigos só têm o id). */
  | { t: 'device'; v: string; name?: LocalizedName }
  /** Situação do equipamento (Esperado, A mais, Fora do recebimento). */
  | { t: 'flag'; v: DeviceFlag }
  /** Respostas de Sim ou Não do equipamento. */
  | { t: 'checks'; v: Partial<Record<string, boolean>>; labels?: Record<string, LocalizedName> }
  /** Nome digitado nos 3 idiomas (categoria, pergunta, bloqueio). */
  | { t: 'names'; v: LocalizedName }
  /** Lista de nomes nos 3 idiomas (ex.: perguntas da categoria). */
  | { t: 'namesList'; v: LocalizedName[] }
  /** Informações de texto pedidas na conferência. */
  | { t: 'deviceFields'; v: DeviceField[] }
  /** Condição da pergunta: só aparece quando outra tem esta resposta. */
  | { t: 'dependsOn'; question: LocalizedName; when: boolean }
  /** Meta de tempo (sem `v` = sem meta). */
  | { t: 'target'; v?: SlaTarget }
  /** Meta global: soma das etapas ou valor próprio. */
  | { t: 'globalTarget'; mode: GlobalMode; fixed?: SlaTarget }
  /** Dias da semana (0 = domingo). */
  | { t: 'weekdays'; v: number[] }
  /** Quando é o feriado / as férias. */
  | { t: 'holidayRule'; v: HolidayRule }
  | { t: 'vacationRule'; v: VacationRule }
  | { t: 'holidayScope'; v: HolidayScope }
  /** Etapa do lote ("finished" = lote finalizado). */
  | { t: 'stage'; v: ProcessingStage | 'finished' }
  /** Etapas escolhidas, na ordem do processamento. */
  | { t: 'stages'; v: ProcessingStage[] }
  /** Documento: nome, serial do equipamento dono (sem = para conferir) e o do equipamento usado no SSD trocado. */
  | { t: 'doc'; name: string; device?: string; host?: string }
  /** Instalação do SO: deu certo ou não, com a observação. */
  | { t: 'os'; ok: boolean; note?: string }
  /** Cronômetro: equipamento, etapa e, ao parar, quanto tempo levou (ms). */
  | { t: 'timer'; serial: string; stage: ProcessingStage; ms?: number }
  /** Foto do equipamento: espaço (1 a 3) e quando foi tirada (a troca fica antes → depois). */
  | { t: 'photo'; serial: string; slot: number; at: string }
  /** Situação no Estoque; ao sair, com o destino. */
  | { t: 'stockStatus'; v: StockStatus; destination?: StockDestination }
  /** Número (ex.: quantidade). */
  | { t: 'number'; v: number }

export interface AuditChange {
  field: AuditField
  before?: AuditValue
  after?: AuditValue
}

export interface AuditEntry {
  id: string
  /** Data e hora (ISO). */
  at: string
  /** Quem fez — copiado na hora, para continuar certo mesmo se a pessoa for renomeada ou excluída. */
  actorId: string
  actorName: string
  actorLogin: string
  where: AuditWhere
  action: AuditAction
  /** Nome do item afetado (ex.: usuário ou cargo), como estava na hora. */
  target?: string
  changes: AuditChange[]
}

export interface Actor {
  id: string
  name: string
  login: string
}

export type AuditInput = Omit<AuditEntry, 'id' | 'at' | 'actorId' | 'actorName' | 'actorLogin'>

export interface AuditApi {
  entries: AuditEntry[]
  /** Registra uma ação de quem está conectado (o servidor põe a data e hora e quem fez). */
  record: (input: AuditInput) => void
}

export const AuditContext = createContext<AuditApi | null>(null)

export function useAudit() {
  const value = useContext(AuditContext)
  if (!value) throw new Error('useAudit precisa estar dentro de <AuditProvider>')
  return value
}
