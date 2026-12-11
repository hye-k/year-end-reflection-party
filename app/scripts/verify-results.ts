// Checks that public/results.enc.json opens with a password typed at the same hidden prompt the encrypt script uses.
// Prints the password length (not the password) so a mismatch with what was intended is easy to spot.
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { WrongPasswordError, decryptText, isEnvelope } from '../src/core/resultsCrypto'

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const raw = rl as unknown as { _writeToOutput: (s: string) => void }
    const write = raw._writeToOutput.bind(rl)
    raw._writeToOutput = (s) => {
      if (s.includes(question)) write(s)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}

const envelope: unknown = JSON.parse(readFileSync(new URL('../public/results.enc.json', import.meta.url), 'utf8'))
if (!isEnvelope(envelope)) {
  console.error('public/results.enc.json 형식이 올바르지 않아요.')
  process.exit(1)
}
const password = await askHidden('비밀번호: ')
console.log(`입력한 글자 수: ${password.length}`)
try {
  await decryptText(envelope, password)
  console.log('열렸어요. 이 비밀번호가 맞아요.')
} catch (error) {
  console.error(error instanceof WrongPasswordError ? '비밀번호가 맞지 않아요.' : '파일을 읽지 못했어요.')
  process.exit(1)
}
