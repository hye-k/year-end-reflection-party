import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Quest } from '../../core/content'
import { buildCards, type Card } from '../../core/cards'
import type { ResultsData } from '../../core/resultsData'
import { Sprite } from '../../ui/Sprite'
import { SPRITE_BOX, positionSprite } from '../personSprites'

interface QuestPageProps {
  data: ResultsData
  quest: Quest
  questNumber: number
  questTotal: number
}

function AnswerBody({ card, quest }: { card: Card; quest: Quest }) {
  const text = { fontSize: 18, lineHeight: 1.55, overflowWrap: 'anywhere', wordBreak: 'keep-all' } as const
  if (quest.input.kind === 'text') return <p style={{ margin: 0, whiteSpace: 'pre-wrap', ...text }}>{card.lines[0]}</p>
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {card.lines.map((line, i) => (
        <li key={i} style={{ display: 'flex', gap: 10, ...text, opacity: line ? 1 : 0.35 }}>
          <span style={{ flex: 'none', color: 'var(--navy)', fontFamily: 'var(--font-head)', minWidth: 20 }}>{i + 1}</span>
          <span style={{ minWidth: 0, whiteSpace: 'pre-wrap' }}>{line || '-'}</span>
        </li>
      ))}
    </ol>
  )
}

// The card body scrolls when the text is taller than the card; the note tells readers there is more below.
function ScrollBody({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const check = () => {
    const el = box.current
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4)
  }
  useLayoutEffect(check)
  return (
    <>
      <div ref={box} className="answer-scroll" onScroll={check} style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
        {children}
      </div>
      {more && <div style={{ flex: 'none', textAlign: 'center', fontSize: 12, color: '#6b5f3d' }}>↓ 아래로 스크롤해서 더 보기</div>}
    </>
  )
}

function AnswerCard({ card, quest, position, revealed, onToggle }: { card: Card; quest: Quest; position: number; revealed: boolean; onToggle: () => void }) {
  const sprite = positionSprite(position)
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onToggle()
        }
      }}
      style={{ flex: '0 0 84%', scrollSnapAlign: 'center', scrollSnapStop: 'always', minWidth: 0, minHeight: '45%', maxHeight: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <div className="px-notch-thin" style={{ boxSizing: 'border-box', width: '100%', display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 16px 16px', background: 'var(--paper)', color: 'var(--ink)', flex: 1, minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flex: 'none' }}>
          <div style={{ position: 'relative', width: SPRITE_BOX.width, height: SPRITE_BOX.height, flex: 'none' }}>
            <Sprite sheet={sprite.sheet} x={0} y={(SPRITE_BOX.height - sprite.height) / 2} scale={sprite.scale} />
          </div>
          <span className="display" style={{ padding: '4px 12px', fontSize: 20, background: revealed ? 'var(--gold)' : 'var(--ink)', color: revealed ? 'var(--ink)' : '#fff', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {revealed ? card.name : '???'}
          </span>
        </div>
        <ScrollBody>
          <AnswerBody card={card} quest={quest} />
        </ScrollBody>
      </div>
    </div>
  )
}

// Reveal state lives here, so the parent keys this component by quest id to hide every name again on each question.
export function QuestPage({ data, quest, questNumber, questTotal }: QuestPageProps) {
  const answered = useMemo(() => buildCards(data, quest).filter((card) => card.answered), [data, quest])
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set())
  const [current, setCurrent] = useState(0)
  const allRevealed = answered.length > 0 && revealed.size === answered.length

  const toggle = (card: Card) =>
    setRevealed((prev) => {
      const next = new Set(prev)
      if (!next.delete(card.personIndex)) next.add(card.personIndex)
      return next
    })

  return (
    <>
      <div className="panel px-notch" style={{ flex: 'none', flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: '12px 14px', margin: '0 6px' }}>
        <div className="display" style={{ flex: 'none', background: 'var(--gold)', border: '3px solid var(--ink)', padding: '2px 8px', fontSize: 18 }}>Q{questNumber}</div>
        <h2 className="display" style={{ margin: 0, fontSize: 20, fontWeight: 400, lineHeight: 1.35, flex: 1, minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'keep-all' }}>{quest.prompt}</h2>
        <span className="display" style={{ flex: 'none', fontSize: 14, color: 'var(--navy)' }}>{questNumber}/{questTotal}</span>
      </div>
      {answered.length === 0 ? (
        <p style={{ margin: 'auto', fontSize: 20, color: '#ebede9' }}>아직 비어 있어요</p>
      ) : (
        <>
          <div
            onScroll={(event) => {
              const box = event.currentTarget
              const slide = box.scrollWidth / answered.length
              setCurrent(Math.min(answered.length - 1, Math.max(0, Math.round(box.scrollLeft / slide))))
            }}
            style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 8%', overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}
          >
            {answered.map((card, position) => (
              <AnswerCard key={card.personIndex} card={card} position={position} quest={quest} revealed={revealed.has(card.personIndex)} onToggle={() => toggle(card)} />
            ))}
          </div>
          <div style={{ flex: 'none', textAlign: 'center', fontSize: 13, color: '#ebede9', opacity: 0.8 }}>카드를 누르면 이름이 보이고, 다시 누르면 가려져요</div>
          <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', color: '#ebede9' }}>
            <span className="display" style={{ fontSize: 18 }}>{current + 1} / {answered.length}</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => setRevealed(allRevealed ? new Set() : new Set(answered.map((card) => card.personIndex)))}
              style={{ color: '#ebede9', fontSize: 15 }}
            >
              {allRevealed ? '이름 모두 가리기' : '이름 모두 보기'}
            </button>
          </div>
        </>
      )}
    </>
  )
}
