/**
 * Conversa com o servidor (C#, em /api). Em desenvolvimento o Vite repassa /api para
 * http://localhost:5080 (vite.config.ts); em produção o próprio servidor entrega as telas.
 * O login fica num cookie que o navegador manda sozinho (o JavaScript não lê).
 */
export class ApiError extends Error {
  /** 0 = sem resposta (servidor fora do ar ou sem rede). */
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(`API ${status}`)
    this.status = status
    this.body = body
  }
}

async function send(method: string, path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(path, { method, credentials: 'same-origin', ...init })
  } catch {
    throw new ApiError(0, null)
  }
}

async function bodyOf(res: Response): Promise<unknown> {
  const text = await res.text().catch(() => '')
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/** Requisição com JSON (ida e volta). Erro = ApiError com o código da resposta. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await send(method, path, {
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await bodyOf(res)
  if (!res.ok) throw new ApiError(res.status, data)
  return data as T
}

/** Envia um arquivo como está (corpo da requisição = o arquivo). */
export async function apiUpload(path: string, file: Blob): Promise<void> {
  const res = await send('PUT', path, { headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file })
  if (!res.ok) throw new ApiError(res.status, await bodyOf(res))
}

/** Baixa um arquivo; undefined = não existe. */
export async function apiDownload(path: string): Promise<Blob | undefined> {
  const res = await send('GET', path, {})
  if (res.status === 404) return undefined
  if (!res.ok) throw new ApiError(res.status, await bodyOf(res))
  return res.blob()
}
