/** Preenche {chaves} de um texto traduzido: fill('Olá {name}', { name: 'Ana' }). */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}
