import { describe, expect, it } from 'vitest'
import { WrongPasswordError, decryptText, encryptText, isEnvelope } from './resultsCrypto'

// A low iteration count keeps the tests fast; the real default is exercised in the script.
const FAST = 1000

describe('resultsCrypto', () => {
  it('decrypts with the same password', async () => {
    const envelope = await encryptText('안녕 hello', 'correct horse battery staple', FAST)
    expect(await decryptText(envelope, 'correct horse battery staple')).toBe('안녕 hello')
  })

  it('rejects a wrong password', async () => {
    const envelope = await encryptText('secret', 'right password right', FAST)
    await expect(decryptText(envelope, 'wrong password wrong')).rejects.toBeInstanceOf(WrongPasswordError)
  })

  it('does not contain the plain text and uses a fresh salt each time', async () => {
    const a = await encryptText('secret-answer', 'pw pw pw pw pw pw', FAST)
    const b = await encryptText('secret-answer', 'pw pw pw pw pw pw', FAST)
    expect(JSON.stringify(a)).not.toContain('secret-answer')
    expect(a.salt).not.toBe(b.salt)
  })

  it('recognises envelopes', async () => {
    expect(isEnvelope(await encryptText('x', 'pw pw pw pw pw pw', FAST))).toBe(true)
    expect(isEnvelope({ values: [] })).toBe(false)
    expect(isEnvelope(null)).toBe(false)
  })
})
