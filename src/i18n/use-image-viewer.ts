import type { ImageViewerLabels } from '../components/ui/ImageViewer'
import { fill } from '../lib/fill'
import { useI18n } from './context'

/** Textos do visualizador de foto no idioma atual (botões, dica e o zoom, ex.: "250%"). */
export function useImageViewerTexts(): { labels: ImageViewerLabels; formatZoom: (percent: number) => string; openText: string } {
  const { t, formatNumber } = useI18n()
  const v = t.imageViewer
  return {
    labels: { close: v.close, zoomIn: v.zoomIn, zoomOut: v.zoomOut, reset: v.reset, hint: v.hint },
    formatZoom: (percent) => fill(v.level, { n: formatNumber(percent) }),
    openText: v.open,
  }
}
