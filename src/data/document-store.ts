import { apiDownload, apiUpload, api } from './api'

/**
 * Arquivos dos lotes (relatórios de sanitização e fotos) guardados no servidor, cada um com o
 * seu id. Os dados de cada arquivo (nome, serial, equipamento) ficam no lote.
 */
const path = (id: string) => `/api/files/${encodeURIComponent(id)}`

/** Envia vários arquivos (id → arquivo). Falha = erro (os já enviados ficam sem uso e são apagados). */
export async function saveFiles(files: { id: string; file: Blob }[]) {
  const sent: string[] = []
  try {
    for (const f of files) {
      await apiUpload(path(f.id), f.file)
      sent.push(f.id)
    }
  } catch (e) {
    void deleteFiles(sent).catch(() => undefined)
    throw e
  }
}

export async function loadFile(id: string): Promise<Blob | undefined> {
  return apiDownload(path(id))
}

export async function deleteFiles(ids: string[]) {
  for (const id of ids) await api('DELETE', path(id))
}

/** Baixa o arquivo com o nome original. false = o arquivo não está mais no servidor. */
export async function downloadFile(id: string, fileName: string) {
  const blob = await loadFile(id)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
