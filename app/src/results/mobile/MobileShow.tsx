import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { REFLECTION_QUESTS } from '../../core/content'
import type { ResultsData } from '../../core/resultsData'
import { findStep, stepKey, type Step } from '../../core/showSteps'
import { GoldButton } from '../../ui/GoldButton'
import { MobileBackdrop } from '../../ui/scenes/MobileBackdrop'
import { MobileSkyBackdrop } from '../../ui/scenes/MobileSkyBackdrop'
import { CHAPTER_TEXTS } from '../chapterText'
import '../../ui/tokens.css'
import { useVisualViewport } from '../../ui/useVisualViewport'
import { useShowModel } from '../useShowModel'
import { AwardPage } from './AwardPage'
import { MandalaPage } from './MandalaPage'
import { QuestPage } from './QuestPage'

// Same key as the laptop show, so a friend who opens both continues in the same place.
const STEP_STORAGE_KEY = 'ydp:v1:results:step'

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
    // ignored on purpose: the view still works without remembering the page
  }
}

const hint = { flex: 'none', textAlign: 'center', fontSize: 13, color: '#ebede9', opacity: 0.7 } as const

// Every step is one full-screen page; swiping up or down snaps from page to page.
export function MobileShow({ data }: { data: ResultsData }) {
  const { now, awards, steps, mandalaCount } = useShowModel(data)
  const { height, offsetTop } = useVisualViewport()
  const scroller = useRef<HTMLDivElement>(null)
  const savedKey = useRef(readSavedKey())

  // Back to the saved page on first paint, and again whenever the page height changes (toolbars, rotation).
  useLayoutEffect(() => {
    const box = scroller.current
    if (!box) return
    box.scrollTop = findStep(steps, savedKey.current) * box.clientHeight
  }, [steps, height])

  useEffect(() => {
    const box = scroller.current
    if (!box) return
    const onScroll = () => {
      const index = Math.min(steps.length - 1, Math.max(0, Math.round(box.scrollTop / box.clientHeight)))
      savedKey.current = stepKey(steps[index])
      writeSavedKey(savedKey.current)
    }
    box.addEventListener('scroll', onScroll, { passive: true })
    return () => box.removeEventListener('scroll', onScroll)
  }, [steps])

  const goTo = (top: number) => scroller.current?.scrollTo({ top, behavior: 'smooth' })
  const goNext = () => goTo((scroller.current?.scrollTop ?? 0) + (scroller.current?.clientHeight ?? 0))

  const renderPage = (step: Step) => {
    switch (step.kind) {
      case 'start':
        return (
          <Centered scene={<MobileSkyBackdrop variant="sunset" />}>
            <div className="label" style={{ color: 'var(--navy)' }}>RESULTS SHOW</div>
            <h1 style={{ margin: 0, fontWeight: 400, fontSize: 30, lineHeight: 1.3, wordBreak: 'keep-all' }}>2026 다이브 로그<br />결과 발표</h1>
            <p className="panel-text" style={{ margin: 0 }}>친구들이 남긴 한 해의 기록을 같이 열어봐요.</p>
            <GoldButton block onClick={goNext}>START</GoldButton>
          </Centered>
        )
      case 'chapter': {
        const text = CHAPTER_TEXTS[step.index]
        const scene = step.index === 0 ? <MobileBackdrop variant="shallow" /> : step.index === 1 ? <MobileBackdrop variant="deep" /> : <MobileSkyBackdrop variant="morning" />
        return (
          <Centered scene={scene}>
            <div className="label" style={{ color: 'var(--navy)' }}>CHAPTER {step.index + 1}</div>
            <h1 style={{ margin: 0, fontWeight: 400, fontSize: 30, lineHeight: 1.3, wordBreak: 'keep-all' }}>{text.title}</h1>
            <p className="panel-text" style={{ margin: 0 }}>{text.subtitle}</p>
            <GoldButton block onClick={goNext}>시작 ▶</GoldButton>
          </Centered>
        )
      }
      case 'quest':
        return <QuestPage key={REFLECTION_QUESTS[step.index].id} data={data} quest={REFLECTION_QUESTS[step.index]} questNumber={step.index + 1} questTotal={REFLECTION_QUESTS.length} />
      case 'award':
        return <AwardPage key={awards[step.index].id} screen={awards[step.index]} data={data} now={now} />
      case 'mandala':
        return <MandalaPage key={step.index} data={data} index={step.index} total={mandalaCount} />
      case 'end':
        return (
          <Centered scene={<MobileSkyBackdrop variant="morning" />}>
            <div className="label" style={{ color: 'var(--navy)' }}>SEASON 2027 · READY</div>
            <h1 style={{ margin: 0, fontWeight: 400, fontSize: 30, lineHeight: 1.3, wordBreak: 'keep-all' }}>오늘의 다이브는<br />여기까지!</h1>
            <p className="panel-text" style={{ margin: 0 }}>다들 수고했어요. 2027 시즌에도 같이 잠수해요.</p>
            <GoldButton block onClick={() => goTo(0)}>처음으로</GoldButton>
          </Centered>
        )
    }
  }

  return (
    <div
      ref={scroller}
      style={{ position: 'fixed', left: 0, right: 0, top: offsetTop, height, overflowY: 'auto', scrollSnapType: 'y mandatory', background: 'linear-gradient(#253a5e, #162238)' }}
    >
      {steps.map((step) => (
        <div
          key={stepKey(step)}
          style={{ position: 'relative', boxSizing: 'border-box', height, scrollSnapAlign: 'start', scrollSnapStop: 'always', display: 'flex', flexDirection: 'column', gap: 10, padding: 'max(14px, env(safe-area-inset-top)) 6px max(10px, env(safe-area-inset-bottom))', color: '#ebede9' }}
        >
          {renderPage(step)}
          <div style={hint}>{step.kind === 'quest' || step.kind === 'award' || step.kind === 'mandala' ? '↑ 위로 밀어서 다음' : ''}</div>
        </div>
      ))}
    </div>
  )
}

// Pages with a scene behind a centred panel (start, chapter dividers, end).
function Centered({ scene, children }: { scene: ReactNode; children: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{scene}</div>
      <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="panel px-notch" style={{ width: '88%', padding: '28px 22px', gap: 16, alignItems: 'center', textAlign: 'center' }}>
          {children}
        </div>
      </div>
    </>
  )
}
