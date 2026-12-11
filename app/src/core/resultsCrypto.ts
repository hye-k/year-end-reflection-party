// Password-based encryption of the results data, so the public site can ship only ciphertext.
// Key = PBKDF2-SHA256(password, random salt); data = AES-256-GCM (a wrong password fails authentication).
// Uses Web Crypto only, so the same code runs in the browser and in the Node script that encrypts.

export const PBKDF2_ITERATIONS = 600_000
export const MIN_PASSWORD_LENGTH = 10

export type Envelope = { v: 1; iterations: number; salt: string; iv: string; data: string }

export class WrongPasswordError extends Error {
  constructor() {
    super('wrong password or damaged data')
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function encryptText(plain: string, password: string, iterations = PBKDF2_ITERATIONS): Promise<Envelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt, iterations)
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain))
  return { v: 1, iterations, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) }
}

export async function decryptText(envelope: Envelope, password: string): Promise<string> {
  const key = await deriveKey(password, fromBase64(envelope.salt), envelope.iterations)
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(envelope.iv) }, key, fromBase64(envelope.data))
    return new TextDecoder().decode(plain)
  } catch {
    throw new WrongPasswordError()
  }
}

export function isEnvelope(value: unknown): value is Envelope {
  const e = value as Partial<Envelope> | null
  return !!e && e.v === 1 && typeof e.iterations === 'number' && typeof e.salt === 'string' && typeof e.iv === 'string' && typeof e.data === 'string'
}
