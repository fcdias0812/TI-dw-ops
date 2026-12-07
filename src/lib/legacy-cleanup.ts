/**
 * Antes do servidor (até a 0.31), os dados ficavam no próprio navegador. Eram só de teste e o
 * sistema começou limpo no servidor: apaga o que sobrou (uma vez por navegador). Preferências
 * da tela (tema, idioma, menu recolhido…) ficam.
 */
const OLD_KEYS = [
  'dwops.users',
  'dwops.session',
  'dwops.audit',
  'dwops.cargos',
  'dwops.clientes',
  'dwops.clientCategories',
  'dwops.stockSheet',
  'dwops.deviceTypes',
  'dwops.deviceQuestions',
  'dwops.devicesSeed',
  'dwops.sla',
  'dwops.lotes',
]

export function cleanLegacyData() {
  try {
    if (!OLD_KEYS.some((k) => localStorage.getItem(k) !== null)) return
    for (const k of OLD_KEYS) localStorage.removeItem(k)
    indexedDB.deleteDatabase('dwops-files')
  } catch {
    /* navegador sem armazenamento: nada a limpar */
  }
}
