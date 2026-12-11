// Bundles app/results-data/*.json, encrypts them with a password and writes public/results.enc.json.
// Run with `npm run results:encrypt`; the password is typed at a hidden prompt (or RESULTS_PASSWORD) and is never stored.
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { MIN_PASSWORD_LENGTH, encryptText } from '../src/core/resultsCrypto'
import { RESULT_SHEETS } from '../src/core/resultsBundle'

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl)
    ;(rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) => {
      if (s.includes(question)) write(s)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}

const root = new URL('..', import.meta.url).pathname
const password = process.env.RESULTS_PASSWORD ?? (await askHidden('비밀번호: '))
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`비밀번호가 짧아요. 공개 파일이라 누구나 대입해 볼 수 있으니 ${MIN_PASSWORD_LENGTH}자 이상(예: 영문·숫자 섞기)으로 해 주세요.`)
  process.exit(1)
}
if (!process.env.RESULTS_PASSWORD && (await askHidden('비밀번호 한 번 더: ')) !== password) {
  console.error('두 번 입력한 비밀번호가 달라요.')
  process.exit(1)
}

const bundle: Record<string, unknown> = {}
for (const name of RESULT_SHEETS) {
  const body = JSON.parse(readFileSync(`${root}results-data/${name}.json`, 'utf8')) as { values: unknown }
  bundle[name] = body.values
}
const envelope = await encryptText(JSON.stringify(bundle), password)
writeFileSync(`${root}public/results.enc.json`, JSON.stringify(envelope))
console.log('public/results.enc.json 을 만들었어요. 이제 npm run deploy 로 올리면 돼요.')
