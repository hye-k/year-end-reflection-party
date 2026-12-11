import { GoldButton } from '../../ui/GoldButton'
import { Panel } from '../../ui/Panel'
import { MorningScene } from '../../ui/scenes/MorningScene'
import { UnderwaterScene } from '../../ui/scenes/UnderwaterScene'
import { CHAPTER_TEXTS } from '../chapterText'

interface ChapterScreenProps {
  index: number
  onPrev: () => void
  onNext: () => void
}

function Scene({ index }: { index: number }) {
  if (index === 0) return <UnderwaterScene variant="shallow" />
  if (index === 1) return <UnderwaterScene variant="deep" />
  return <MorningScene />
}

// Divider between the sections of the show; the scene changes with the chapter.
export function ChapterScreen({ index, onPrev, onNext }: ChapterScreenProps) {
  const text = CHAPTER_TEXTS[index]
  return (
    <>
      <Scene index={index} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Panel style={{ width: 720, padding: '36px 40px 40px', gap: 20, alignItems: 'center', textAlign: 'center' }}>
          <div className="label" style={{ color: 'var(--navy)' }}>CHAPTER {index + 1}</div>
          <h1 style={{ margin: 0, fontWeight: 400, fontSize: 56, lineHeight: 1.25 }}>{text.title}</h1>
          <p className="panel-text">{text.subtitle}</p>
        </Panel>
      </div>
      <div style={{ position: 'absolute', left: 40, right: 40, bottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <GoldButton size="sm" onClick={onPrev}>이전</GoldButton>
        <span style={{ fontSize: 18, color: '#ebede9', opacity: 0.8 }}>→ 또는 Space로 시작</span>
        <GoldButton size="sm" onClick={onNext}>다음</GoldButton>
      </div>
    </>
  )
}
