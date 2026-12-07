import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { api, ApiError } from './api'

/**
 * Cópia local dos dados do servidor (C#) que as telas leem e alteram.
 *
 * - Ao entrar, busca tudo (GET /api/sync?since=0); depois, a cada poucos segundos, só o que mudou.
 * - Alterar é imediato na tela; a gravação vai para o servidor numa fila, uma por vez, na ordem.
 * - Cada registro tem versão: se outra pessoa gravou antes, o servidor recusa (409) e fica a versão
 *   dele (a tela avisa). Sem conexão, a fila espera e tenta de novo sozinha.
 * - Um módulo vazio recebe os dados iniciais do navegador uma única vez (POST .../init).
 *
 * As telas não usam isto direto: os provedores de src/data/ usam useCollection / useDoc, com o
 * mesmo jeito do useState que já tinham.
 */

/** Registro como vem do servidor (nomes curtos). */
export interface RecordDto {
  c: string
  id: string
  v: number
  s: number
  cs: number
  o: number
  d: unknown
  x: boolean
}

interface SyncResult {
  seq: number
  initialized: string[]
  records: RecordDto[]
}

/** Registro na cópia local: posição, ordem de criação e conteúdo. */
interface Local {
  o: number
  cs: number
  d: unknown
}

/** O que o servidor tem de cada registro: versão e se está excluído (base das gravações). */
interface Known {
  v: number
  x: boolean
}

type Op =
  | { kind: 'put'; c: string; id: string; data: unknown; ord: number; groups: number[] }
  | { kind: 'del'; c: string; id: string; groups: number[] }
  | { kind: 'call'; run: () => Promise<void>; group: number }

/** Sem o grupo (é posto ao entrar na fila). */
type NewOp = Op extends infer O ? (O extends { groups: number[] } ? Omit<O, 'groups'> : Omit<O, 'group'>) : never

export type StorePhase = 'idle' | 'loading' | 'ready'

export interface StoreStatus {
  phase: StorePhase
  /** Sem resposta do servidor: as alterações esperam na fila. */
  offline: boolean
  /** Alterações ainda não confirmadas pelo servidor. */
  pending: number
  /** Conta as vezes em que valeu a versão de outra pessoa (a tela avisa quando sobe). */
  conflicts: number
  /** Conta as alterações recusadas por falta de permissão. */
  denied: number
}

const POLL_MS = 4000
const RETRY_MS = [1000, 2000, 4000, 8000, 15000]
const DOC_ID = 'main'
/** Coleções que só o servidor preenche (não recebem dados iniciais do navegador). */
const SERVER_OWNED = new Set(['users', 'audit'])
const IDLE: StoreStatus ={ phase: 'idle', offline: false, pending: 0, conflicts: 0, denied: 0 }

const keyOf = (c: string, id: string) => `${c}\u0000${id}`

class ServerStore {
  private data = new Map<string, Map<string, Local>>()
  private known = new Map<string, Known>()
  private initialized = new Set<string>()
  private initializing = new Set<string>()
  private seq = 0
  private queue: Op[] = []
  private running = false
  private polling = false
  private pollTimer: number | undefined
  private session = 0
  private listeners = new Set<() => void>()
  private cache = new Map<string, unknown[]>()
  private status: StoreStatus = IDLE
  /** Chamado quando o servidor diz que a sessão acabou (401). */
  onSignedOut: () => void = () => {}

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private emit(collections?: Iterable<string>) {
    if (collections) for (const c of collections) this.cache.delete(c)
    for (const fn of this.listeners) fn()
  }

  private setStatus(patch: Partial<StoreStatus>) {
    const changed = (Object.keys(patch) as (keyof StoreStatus)[]).some((k) => this.status[k] !== patch[k])
    if (!changed) return
    this.status = { ...this.status, ...patch }
    this.emit()
  }

  getStatus = () => this.status

  /* ---------- sessão ---------- */

  /** Depois de entrar: busca tudo e passa a acompanhar as mudanças. */
  async start() {
    this.stop()
    const session = this.session
    this.setStatus({ phase: 'loading' })
    for (;;) {
      try {
        const res = await api<SyncResult>('GET', '/api/sync?since=0')
        if (session !== this.session) return
        this.apply(res, true)
        this.setStatus({ phase: 'ready', offline: false })
        this.schedulePoll()
        return
      } catch (e) {
        if (session !== this.session) return
        if (e instanceof ApiError && e.status === 401) return this.signedOut()
        this.setStatus({ offline: true })
        await wait(RETRY_MS[2])
      }
    }
  }

  /** Ao sair: esquece tudo o que estava no navegador. */
  stop() {
    this.session++
    window.clearTimeout(this.pollTimer)
    this.data.clear()
    this.known.clear()
    this.cache.clear()
    this.initialized.clear()
    this.initializing.clear()
    this.rejected.clear()
    this.queue = []
    this.seq = 0
    this.status = IDLE
    this.emit()
  }

  private signedOut() {
    this.stop()
    this.onSignedOut()
  }

  /* ---------- leitura ---------- */

  isInitialized(c: string) {
    return SERVER_OWNED.has(c) ? this.status.phase === 'ready' : this.initialized.has(c)
  }

  /** Itens da coleção na ordem guardada. O mesmo array enquanto nada muda (para o React). */
  list<T>(c: string): T[] {
    const cached = this.cache.get(c)
    if (cached) return cached as T[]
    const map = this.data.get(c)
    const items = map ? [...map.values()].sort((a, b) => a.o - b.o || a.cs - b.cs).map((r) => r.d as T) : []
    this.cache.set(c, items)
    return items
  }

  doc<T>(c: string): T | undefined {
    return this.data.get(c)?.get(DOC_ID)?.d as T | undefined
  }

  private mapOf(c: string) {
    let map = this.data.get(c)
    if (!map) this.data.set(c, (map = new Map()))
    return map
  }

  /** Aplica o que veio do servidor. Registro com gravação nossa ainda na fila fica como está aqui. */
  private apply(res: SyncResult, full: boolean) {
    const touched = new Set<string>()
    for (const name of res.initialized) this.initialized.add(name)
    const busy = full ? new Set<string>() : this.pendingKeys()
    for (const r of res.records) {
      const k = keyOf(r.c, r.id)
      if (busy.has(k)) continue
      const known = this.known.get(k)
      if (known && known.v >= r.v) continue
      this.known.set(k, { v: r.v, x: r.x })
      touched.add(r.c)
      if (r.x) this.data.get(r.c)?.delete(r.id)
      else this.mapOf(r.c).set(r.id, { o: r.o, cs: r.cs, d: r.d })
    }
    this.seq = Math.max(this.seq, res.seq)
    this.emit(touched)
  }

  private pendingKeys() {
    const keys = new Set<string>()
    for (const op of this.queue) if (op.kind !== 'call') keys.add(keyOf(op.c, op.id))
    return keys
  }

  private schedulePoll() {
    window.clearTimeout(this.pollTimer)
    const session = this.session
    this.pollTimer = window.setTimeout(() => void this.poll(session), POLL_MS)
  }

  /** Busca o que mudou desde a última vez. */
  async poll(session = this.session) {
    if (session !== this.session || this.status.phase !== 'ready' || this.polling) return
    this.polling = true
    try {
      const res = await api<SyncResult>('GET', `/api/sync?since=${this.seq}`)
      if (session !== this.session) return
      this.apply(res, false)
      if (!this.running) this.setStatus({ offline: false })
    } catch (e) {
      if (session !== this.session) return
      if (e instanceof ApiError && e.status === 401) return this.signedOut()
      if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) this.setStatus({ offline: true })
    } finally {
      this.polling = false
      if (session === this.session) this.schedulePoll()
    }
  }

  /* ---------- escrita ---------- */

  /**
   * Troca a coleção inteira pela lista nova: grava só o que mudou (item novo, alterado ou que mudou
   * de lugar) e exclui o que saiu. Os itens precisam ter `id`.
   */
  setList<T extends { id: string }>(c: string, next: T[]) {
    this.initialized.add(c)
    const map = this.mapOf(c)
    const seen = new Set<string>()
    let prevOrd = -Infinity
    next.forEach((item, i) => {
      seen.add(item.id)
      const cur = map.get(item.id)
      // posição: fica a guardada se ainda está em ordem; senão, entre os vizinhos
      let ord = cur?.o
      if (ord === undefined || !(ord > prevOrd)) {
        const after = next.slice(i + 1).find((n) => (map.get(n.id)?.o ?? -Infinity) > prevOrd)
        const nextOrd = after ? map.get(after.id)!.o : undefined
        if (prevOrd === -Infinity) ord = nextOrd === undefined ? 0 : nextOrd - 1
        else ord = nextOrd === undefined ? prevOrd + 1 : (prevOrd + nextOrd) / 2
      }
      prevOrd = ord
      if (cur && cur.o === ord && (cur.d === item || same(cur.d, item))) return
      map.set(item.id, { o: ord, cs: cur?.cs ?? Number.MAX_SAFE_INTEGER, d: item })
      this.enqueue({ kind: 'put', c, id: item.id, data: item, ord })
    })
    for (const id of [...map.keys()]) {
      if (seen.has(id)) continue
      map.delete(id)
      this.enqueue({ kind: 'del', c, id })
    }
    this.emit([c])
  }

  setDoc<T>(c: string, value: T) {
    this.initialized.add(c)
    const map = this.mapOf(c)
    const cur = map.get(DOC_ID)
    if (cur && (cur.d === value || same(cur.d, value))) return
    map.set(DOC_ID, { o: 0, cs: cur?.cs ?? 0, d: value })
    this.enqueue({ kind: 'put', c, id: DOC_ID, data: value, ord: 0 })
    this.emit([c])
  }

  /** Dados iniciais de um módulo ainda vazio no servidor (uma vez por módulo). */
  async init(c: string, items: { id: string; data: unknown }[]) {
    if (SERVER_OWNED.has(c) || this.initialized.has(c) || this.initializing.has(c) || this.status.phase !== 'ready') return
    this.initializing.add(c)
    const session = this.session
    try {
      await api('POST', `/api/store/${c}/init`, items.map((it, i) => ({ id: it.id, data: it.data, ord: i })))
      if (session !== this.session || this.initialized.has(c)) return
      // o servidor gravou como veio (versão 1): já vale aqui, sem esperar a próxima busca
      const map = this.mapOf(c)
      items.forEach((it, i) => {
        map.set(it.id, { o: i, cs: i, d: it.data })
        this.known.set(keyOf(c, it.id), { v: 1, x: false })
      })
      this.initialized.add(c)
      this.emit([c])
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return this.signedOut()
      // 409 = outra pessoa já mandou: a próxima busca traz
      if (session === this.session) void this.poll()
    } finally {
      this.initializing.delete(c)
    }
  }

  /** Põe na fila uma chamada que precisa ir depois das gravações já pedidas (ex.: senha de usuário novo). */
  after(run: () => Promise<void>) {
    this.enqueue({ kind: 'call', run })
  }

  /** Registro já gravado pelo servidor (ex.: auditoria): aparece sem esperar a próxima busca. */
  insert(dto: RecordDto) {
    this.apply({ seq: 0, initialized: [], records: [dto] }, false)
  }

  /**
   * Grupo = tudo o que uma ação pediu de uma vez (gravações + auditoria, no mesmo instante).
   * Se o servidor recusar uma gravação do grupo, as chamadas do grupo (a auditoria daquela
   * mudança, a senha do usuário novo) não vão: a mudança não aconteceu.
   */
  private group = 0
  private groupOpen = false
  private rejected = new Set<number>()

  private currentGroup() {
    if (!this.groupOpen) {
      this.groupOpen = true
      queueMicrotask(() => {
        this.group++
        this.groupOpen = false
      })
    }
    return this.group
  }

  private enqueue(input: NewOp) {
    const g = this.currentGroup()
    const op: Op = input.kind === 'call' ? { ...input, group: g } : { ...input, groups: [g] }
    if (op.kind === 'put') {
      // ainda não enviada: troca pela gravação mais nova do mesmo registro
      const at = this.lastIndexFor(op.c, op.id)
      const old = this.queue[at]
      if (at > 0 && old.kind === 'put') {
        this.queue[at] = { ...op, groups: [...old.groups, g] }
        return
      }
    }
    this.queue.push(op)
    this.setStatus({ pending: this.queue.length })
    void this.drain()
  }

  private lastIndexFor(c: string, id: string) {
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i]
      if (q.kind !== 'call' && q.c === c && q.id === id) return i
    }
    return -1
  }

  private async drain() {
    if (this.running) return
    this.running = true
    const session = this.session
    let attempt = 0
    try {
      while (this.queue.length > 0 && session === this.session) {
        const op = this.queue[0]
        try {
          await this.send(op)
          attempt = 0
          if (this.status.offline) this.setStatus({ offline: false })
        } catch (e) {
          if (session !== this.session) return
          const status = e instanceof ApiError ? e.status : 0
          if (status === 401) return this.signedOut()
          if (status === 0 || status >= 500 || status === 429) {
            if (status !== 429) this.setStatus({ offline: true })
            await wait(RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)])
            continue
          }
          this.reject(op, e as ApiError)
        }
        if (session !== this.session) return
        this.queue.shift()
        this.setStatus({ pending: this.queue.length })
      }
    } finally {
      this.running = false
      // saiu e entrou de novo enquanto esperava: a fila da sessão nova segue
      if (session !== this.session && this.queue.length > 0) void this.drain()
    }
  }

  private async send(op: Op) {
    if (op.kind === 'call') return this.rejected.has(op.group) ? undefined : op.run()
    const k = keyOf(op.c, op.id)
    const known = this.known.get(k)
    const base = known && !known.x ? known.v : 0
    const path = `/api/store/${op.c}/${encodeURIComponent(op.id)}`
    if (op.kind === 'put') {
      const res = await api<{ version: number }>('PUT', path, { data: op.data, baseVersion: base, ord: op.ord })
      this.known.set(k, { v: res.version, x: false })
    } else if (base > 0) {
      const res = await api<{ version: number }>('DELETE', `${path}?baseVersion=${base}`)
      if (res.version > 0) this.known.set(k, { v: res.version, x: true })
    }
  }

  /** O servidor recusou: fica a versão dele e saem da fila as outras gravações do mesmo registro. */
  private reject(op: Op, e: ApiError) {
    if (op.kind === 'call') {
      if (e.status === 403) this.setStatus({ denied: this.status.denied + 1 })
      return
    }
    const k = keyOf(op.c, op.id)
    const dropped = this.queue.slice(1).filter((q) => q.kind !== 'call' && keyOf(q.c, q.id) === k)
    for (const q of [op, ...dropped]) if (q.kind !== 'call') for (const g of q.groups) this.rejected.add(g)
    this.queue = [this.queue[0], ...this.queue.slice(1).filter((q) => !dropped.includes(q))]
    const body = e.body as { error?: string; current?: RecordDto | null } | null
    const map = this.mapOf(op.c)
    if (e.status === 409 && body?.error === 'conflict') {
      const cur = body.current
      if (cur) this.known.set(k, { v: cur.v, x: cur.x })
      else this.known.delete(k)
      if (!cur || cur.x) map.delete(op.id)
      else map.set(op.id, { o: cur.o, cs: cur.cs, d: cur.d })
      this.setStatus({ conflicts: this.status.conflicts + 1 })
      this.emit([op.c])
      return
    }
    // recusado por outro motivo (permissão, login repetido…): volta ao que o servidor tem
    map.delete(op.id)
    if (e.status === 403) this.setStatus({ denied: this.status.denied + 1 })
    else this.setStatus({ conflicts: this.status.conflicts + 1 })
    this.emit([op.c])
    void this.refetch(op.c, op.id)
  }

  /** Busca de novo um registro (a busca normal só traz o que mudou desde a última vez). */
  private async refetch(c: string, id: string) {
    const session = this.session
    try {
      const res = await api<SyncResult>('GET', '/api/sync?since=0')
      const rec = res.records.find((r) => r.c === c && r.id === id)
      const k = keyOf(c, id)
      if (session !== this.session || !rec || this.pendingKeys().has(k)) return
      this.known.set(k, { v: rec.v, x: false })
      this.mapOf(c).set(id, { o: rec.o, cs: rec.cs, d: rec.d })
      this.emit([c])
    } catch {
      /* a próxima busca acerta */
    }
  }
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/** Mesmo conteúdo (para não regravar o que só foi copiado). */
function same(a: unknown, b: unknown) {
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}

export const store = new ServerStore()

/** Situação da conexão com o servidor (aviso na tela). */
export function useStoreStatus() {
  return useSyncExternalStore(store.subscribe, store.getStatus)
}

/** Só a fase (parado / carregando / pronto): não muda a cada gravação. */
export function useStorePhase() {
  return useSyncExternalStore(store.subscribe, () => store.getStatus().phase)
}

type Updater<T> = T | ((prev: T) => T)

/** Dados iniciais calculados uma vez por coleção (o mesmo valor entre renderizações). */
const seeds = new Map<string, unknown>()
function seedOf<T>(c: string, make: () => T): T {
  if (!seeds.has(c)) seeds.set(c, make())
  return seeds.get(c) as T
}

/**
 * Coleção de registros guardada no servidor, com o jeito do useState. `initial` são os dados
 * iniciais do módulo: valem até o servidor responder e vão para lá se o módulo ainda estiver vazio.
 */
export function useCollection<T extends { id: string }>(c: string, initial: T[] | (() => T[])) {
  const snapshot = useSyncExternalStore(store.subscribe, () => (store.isInitialized(c) ? store.list<T>(c) : null))
  const ready = useStorePhase() === 'ready'
  const seed = seedOf(c, () => (typeof initial === 'function' ? initial() : initial))
  const empty = snapshot === null

  useEffect(() => {
    if (ready && empty) void store.init(c, seed.map((it) => ({ id: it.id, data: it })))
  }, [c, ready, empty, seed])

  const set = useCallback(
    (next: Updater<T[]>) => {
      const prev = store.isInitialized(c) ? store.list<T>(c) : seed
      store.setList(c, typeof next === 'function' ? next(prev) : next)
    },
    [c, seed],
  )
  return [snapshot ?? seed, set] as const
}

/** Um documento único guardado no servidor (ex.: metas de SLA), com o jeito do useState. */
export function useDoc<T>(c: string, initial: T) {
  const snapshot = useSyncExternalStore(store.subscribe, () => store.doc<T>(c))
  const ready = useStorePhase() === 'ready'
  const seed = seedOf(c, () => initial)
  const empty = !store.isInitialized(c)

  useEffect(() => {
    if (ready && empty) void store.init(c, [{ id: DOC_ID, data: seed }])
  }, [c, ready, empty, seed])

  const set = useCallback(
    (next: Updater<T>) => {
      const prev = store.doc<T>(c) ?? seed
      store.setDoc(c, typeof next === 'function' ? (next as (p: T) => T)(prev) : next)
    },
    [c, seed],
  )
  return [snapshot ?? seed, set] as const
}
