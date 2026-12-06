/**
 * Senhas do protótipo: guardadas só como "hash" (SHA-256 com sal), nunca o texto.
 * Quando houver servidor, a conferência de senha passa a ser feita lá.
 */
function toHex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function newSalt() {
  return toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
}

export async function hashPassword(password: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  return toHex(await crypto.subtle.digest('SHA-256', data))
}

/** Senha aleatória para "Redefinir senha" (sem letras que se confundem: 0/O, 1/l/I). */
export function generatePassword(length = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const random = crypto.getRandomValues(new Uint32Array(length))
  return [...random].map((n) => chars[n % chars.length]).join('')
}
