import { useEffect, useState } from 'react'
import { loadFile } from '../../data/document-store'
import type { DevicePhoto } from '../../data/lotes-context'

/**
 * Endereços para mostrar as fotos guardadas no navegador (id do arquivo → endereço).
 * Os endereços são liberados quando as fotos mudam ou a tela fecha.
 */
export function usePhotoUrls(photos: DevicePhoto[] | undefined) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const key = (photos ?? []).map((p) => p.fileId).join(',')

  useEffect(() => {
    let alive = true
    const made: string[] = []
    const ids = key ? key.split(',') : []
    void Promise.all(
      ids.map(async (id) => {
        const blob = await loadFile(id).catch(() => undefined)
        if (!blob) return null
        const url = URL.createObjectURL(blob)
        if (!alive) {
          URL.revokeObjectURL(url)
          return null
        }
        made.push(url)
        return [id, url] as const
      }),
    ).then((entries) => {
      if (alive) setUrls(Object.fromEntries(entries.filter((x) => x !== null)))
    })
    return () => {
      alive = false
      made.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [key])

  return urls
}
