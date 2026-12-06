/**
 * PROTÓTIPO: o conteúdo dos documentos dos lotes (relatórios de sanitização)
 * fica no IndexedDB do navegador, que aguenta bem mais que o localStorage. Os
 * dados de cada documento (nome, serial, equipamento) ficam no lote. Quando
 * houver servidor, só este arquivo muda.
 */
const DB_NAME = 'dwops-files'
const STORE = 'documents'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = work(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req ? req.result : undefined)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

/** Guarda vários arquivos de uma vez (id → arquivo). Falha = nenhum fica guardado. */
export async function saveFiles(files: { id: string; file: Blob }[]) {
  await run('readwrite', (store) => {
    for (const f of files) store.put(f.file, f.id)
  })
}

export async function loadFile(id: string): Promise<Blob | undefined> {
  return run<Blob>('readonly', (store) => store.get(id) as IDBRequest<Blob>)
}

export async function deleteFiles(ids: string[]) {
  if (ids.length === 0) return
  await run('readwrite', (store) => {
    for (const id of ids) store.delete(id)
  })
}

/** Baixa o arquivo com o nome original. false = o arquivo não está mais no navegador. */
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
