import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { REFLECTION_QUESTS } from '../core/content'
import { buildResultsData, type ResultsData } from '../core/resultsData'
import { toRawSheets } from '../core/resultsBundle'
import { WrongPasswordError, decryptText, isEnvelope } from '../core/resultsCrypto'
import { findStep, stepKey } from '../core/showSteps'
import { Stage } from '../ui/Stage'
import { useIsMobile } from '../ui/useLayout'
import '../ui/tokens.css'
import { MobileShow } from './mobile/MobileShow'
import { useShowModel } from './useShowModel'
import { AwardScreen } from './screens/AwardScreen'
import { ChapterScreen } from './screens/ChapterScreen'
import { EndScreen } from './screens/EndScreen'
import { MandalaGalleryScreen } from './screens/MandalaGalleryScreen'
import { QuestBoard } from './screens/QuestBoard'
import { StartScreen } from './screens/StartScreen'
import { StepInterceptContext, useInterceptRef } from './stepIntercept'

const STEP_STORAGE_KEY = 'ydp:v1:results:step'
const ENCRYPTED_FILE = 'results.enc.json'

type Load = { status: 'locked'; failure?: string } | { status: 'opening' } | { status: 'ready'; data: ResultsData }

// A missing file can come back as the dev server's HTML fallback with status 200, so the body is checked too.
async function openWithPassword(password: string): Promise<Load> {
  let envelope: unknown
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}${ENCRYPTED_FILE}`)
    if (!response.ok) throw new Error(String(response.status))
    envelope = await response.json()
  } catch {
    return { status: 'locked', failure: '암호화된 데이터 파일을 불러오지 못했어요. npm run results:encrypt 로 만든 뒤 다시 시도해 주세요.' }
  }
  // Web Crypto only exists on https pages and localhost; an http address on a local network has none.
  if (!globalThis.crypto?.subtle) return { status: 'locked', failure: '이 주소는 보안 연결(https)이 아니라 열 수 없어요. https 주소로 접속해 주세요.' }
  if (!isEnvelope(envelope)) return { status: 'locked', failure: '데이터 파일 형식이 올바르지 않아요.' }
  try {
    const bundle: unknown = JSON.parse(await decryptText(envelope, password))
    return { status: 'ready', data: buildResultsData(toRawSheets(bundle)) }
  } catch (error) {
    if (error instanceof WrongPasswordError) return { status: 'locked', failure: '비밀번호가 맞지 않아요.' }
    return { status: 'locked', failure: '데이터를 읽지 못했어요.' }
  }
}

function readSavedKey(): string | null {
  try {
    return localStorage.getItem(STEP_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeSavedKey(key: string) {
  try {
    localStorage.setItem(STEP_STORAGE_KEY, key)
  } catch {
    // ignored on purpose: the show still works without remembering the step
  }
}

const message = { padding: 24, color: '#ebede9', lineHeight: 1.6 } as const

export default function ResultsApp() {
  const [load, setLoad] = useState<Load>({ status: 'locked' })
  const [password, setPassword] = useState('')
  const mobile = useIsMobile()

  if (load.status === 'ready') return mobile ? <MobileShow data={load.data} /> : <Show data={load.data} />

  const opening = load.status === 'opening'
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (opening || password === '') return
    setLoad({ status: 'opening' })
    void openWithPassword(password).then(setLoad)
  }
  return (
    <form onSubmit={submit} style={{ ...message, maxWidth: 420, margin: '15vh auto 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h1 style={{ margin: 0, fontWeight: 400, fontSize: 24 }}>2026 다이브 로그 결과</h1>
      <p style={{ margin: 0 }}>비밀번호를 입력하면 결과를 볼 수 있어요.</p>
      <input
        type="password"
        autoFocus
        autoComplete="off"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        aria-label="비밀번호"
        style={{ padding: 10, fontSize: 16 }}
      />
      <button type="submit" disabled={opening} style={{ padding: 10, fontSize: 16 }}>
        {opening ? '여는 중…' : '열기'}
      </button>
      {load.status === 'locked' && load.failure && <p role="alert" style={{ margin: 0, color: '#ffb4a8' }}>{load.failure}</p>}
    </form>
  )
}

function Show({ data }: { data: ResultsData }) {
  const { now, awards, steps, mandalaCount } = useShowModel(data)
  const [position, setPosition] = useState(() => findStep(steps, readSavedKey()))
  const step = steps[position]
  const intercept = useInterceptRef()

  useEffect(() => {
    writeSavedKey(stepKey(step))
  }, [step])

  const goNext = useCallback(() => setPosition((p) => Math.min(steps.length - 1, p + 1)), [steps.length])
  const goPrev = useCallback(() => setPosition((p) => Math.max(0, p - 1)), [])
  const goStart = useCallback(() => setPosition(0), [])

  const handlers = useRef({ goNext, goPrev })
  useEffect(() => {
    handlers.current = { goNext, goPrev }
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const direction = event.key === 'ArrowRight' || event.key === ' ' ? 'next' : event.key === 'ArrowLeft' ? 'prev' : null
      if (!direction) return
      if (event.key === ' ') event.preventDefault()
      if (event.repeat) return
      if (intercept.current?.(direction)) return
      if (direction === 'next') handlers.current.goNext()
      else handlers.current.goPrev()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [intercept])

  return (
    <StepInterceptContext.Provider value={intercept}>
      <Stage>
        {step.kind === 'start' && <StartScreen warnings={data.warnings} onStart={goNext} />}
        {step.kind === 'chapter' && <ChapterScreen index={step.index} onPrev={goPrev} onNext={goNext} />}
        {step.kind === 'end' && <EndScreen onHome={goStart} />}
        {step.kind === 'quest' && (
          <QuestBoard key={REFLECTION_QUESTS[step.index].id} data={data} quest={REFLECTION_QUESTS[step.index]} questNumber={step.index + 1} questTotal={REFLECTION_QUESTS.length} onPrev={goPrev} onNext={goNext} />
        )}
        {step.kind === 'award' && <AwardScreen key={awards[step.index].id} screen={awards[step.index]} data={data} now={now} onPrev={goPrev} onNext={goNext} />}
        {step.kind === 'mandala' && <MandalaGalleryScreen key={step.index} data={data} index={step.index} total={mandalaCount} onPrev={goPrev} onNext={goNext} />}
      </Stage>
    </StepInterceptContext.Provider>
  )
}
