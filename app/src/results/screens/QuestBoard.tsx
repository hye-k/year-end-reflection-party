import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { Quest } from '../../core/content'
import { buildCards, type Card } from '../../core/cards'
import { cyclicOffset, rotate } from '../../core/carousel'
import { fitFontSize } from '../../core/fitFont'
import type { ResultsData } from '../../core/resultsData'
import { GoldButton } from '../../ui/GoldButton'
import { Sprite } from '../../ui/Sprite'
import { SPRITE_BOX, positionSprite } from '../personSprites'
import { useStepIntercept } from '../stepIntercept'

interface QuestBoardProps {
  data: ResultsData
  quest: Quest
  questNumber: number
  questTotal: number
  onPrev: () => void
  onNext: () => void
}

const BODY_FONT = 22
const CLAMP_LINES = 5

function NamePlate({ name, revealed }: { name: string; revealed: boolean }) {
  return (
    <div
      className="display"
      style={{
        padding: '6px 14px',
        background: revealed ? 'var(--gold)' : 'var(--ink)',
        color: revealed ? 'var(--ink)' : '#fff',
        fontSize: 22,
        lineHeight: 1.2,
        maxWidth: 150,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {revealed ? name : '???'}
    </div>
  )
}

function CardBody({ card, quest, full, fontSize = BODY_FONT }: { card: Card; quest: Quest; full: boolean; fontSize?: number }) {
  const text = { fontSize, lineHeight: 1.45, overflowWrap: 'anywhere', wordBreak: 'keep-all', color: 'var(--ink)' } as const
  if (quest.input.kind === 'text') {
    const clamp: CSSProperties | null = full ? null : { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: CLAMP_LINES, overflow: 'hidden' }
    return <p style={{ margin: 0, whiteSpace: 'pre-wrap', ...text, ...clamp }}>{card.lines[0]}</p>
  }
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: full ? 12 : 3 }}>
      {card.lines.map((line, i) => (
        <li
          key={i}
          style={{
            display: 'flex',
            gap: 10,
            ...text,
            lineHeight: full ? 1.45 : 1.3,
            opacity: line ? 1 : 0.35,
            ...(full ? null : { whiteSpace: 'nowrap' }),
          }}
        >
          <span style={{ flex: 'none', color: 'var(--navy)', fontFamily: 'var(--font-head)', minWidth: 22 }}>{i + 1}</span>
          <span style={{ minWidth: 0, ...(full ? { whiteSpace: 'pre-wrap' } : { overflow: 'hidden', textOverflow: 'ellipsis' }) }}>{line || '-'}</span>
        </li>
      ))}
    </ol>
  )
}

const COLUMNS = 4
const GRID_HEIGHT = 548
const HOVER_SCALE_X = 1.6
const HOVER_SCALE_Y = 1.3
const CARD_WIDTH = 290
const OVERLAY_CHROME = { width: 40, height: 110 }
const FONT_CHOICES = [26, 22, 20, 18, 16, 14]

function fitOverlayFont(lines: string[], numbered: boolean): number {
  return fitFontSize(lines, numbered, { width: CARD_WIDTH * HOVER_SCALE_X - OVERLAY_CHROME.width, height: GRID_HEIGHT - OVERLAY_CHROME.height }, FONT_CHOICES)
}

function CardTile({ card, quest, position, revealed, hovered, onToggle, onHover }: {
  card: Card
  quest: Quest
  position: number
  revealed: boolean
  hovered: boolean
  onToggle: () => void
  onHover: (hovering: boolean) => void
}) {
  const empty = !card.answered
  const col = position % COLUMNS
  const row = Math.floor(position / COLUMNS)
  const enlarged = hovered && !empty
  // The enlarged card is anchored to the grid edge it touches, so it never leaves the stage.
  const horizontal = col === 0 ? { left: 0 } : col === COLUMNS - 1 ? { right: 0 } : { left: `${-(HOVER_SCALE_X - 1) * 50}%` }
  const vertical = row === 0 ? { top: 0 } : { bottom: 0 }
  const sprite = positionSprite(position)
  const header = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: SPRITE_BOX.height, flex: 'none' }}>
      <div style={{ position: 'relative', width: SPRITE_BOX.width, height: SPRITE_BOX.height, flex: 'none' }}>
        <Sprite sheet={sprite.sheet} x={0} y={(SPRITE_BOX.height - sprite.height) / 2} scale={sprite.scale} opacity={empty ? 0.45 : 1} />
      </div>
      <NamePlate name={card.name} revealed={revealed} />
    </div>
  )
  return (
    <div
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      style={{ position: 'relative', minHeight: 0, zIndex: enlarged ? 20 : 0 }}
    >
      <button
        type="button"
        className="px-notch-thin"
        onClick={empty ? undefined : onToggle}
        aria-disabled={empty}
        style={{
          boxSizing: 'border-box',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: '12px 16px 14px',
          textAlign: 'left',
          font: 'inherit',
          border: 0,
          borderRadius: 0,
          background: empty ? '#cfd3d2' : 'var(--paper)',
          cursor: empty ? 'default' : 'pointer',
        }}
      >
        {header}
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: empty ? 'center' : 'flex-start' }}>
          {empty ? (
            <p style={{ margin: 0, textAlign: 'center', fontSize: BODY_FONT, color: '#6d7776' }}>아직 비어 있어요</p>
          ) : (
            <CardBody card={card} quest={quest} full={false} />
          )}
        </div>
      </button>
      {enlarged && (
        <div
          className="px-notch-thin"
          onClick={onToggle}
          style={{
            position: 'absolute',
            ...horizontal,
            ...vertical,
            boxSizing: 'border-box',
            width: `${HOVER_SCALE_X * 100}%`,
            minHeight: `${HOVER_SCALE_Y * 100}%`,
            maxHeight: GRID_HEIGHT,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            padding: '16px 20px 18px',
            background: 'var(--paper)',
            cursor: 'pointer',
          }}
        >
          {header}
          <CardBody card={card} quest={quest} full fontSize={fitOverlayFont(card.lines, quest.input.kind !== 'text')} />
        </div>
      )}
    </div>
  )
}


type View = 'grid' | 'carousel'
const VIEW_STORAGE_KEY = 'ydp:v1:results:view'

function readView(): View {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'grid' ? 'grid' : 'carousel'
  } catch {
    return 'carousel'
  }
}

function writeView(view: View) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view)
  } catch {
    // Storage can be blocked; the view then just resets on reload.
  }
}

const CAROUSEL_HEIGHT = 500
const CAROUSEL_CARD = { width: 480, height: 496 }
const CAROUSEL_CHROME = { width: 44, height: 112 }
const CAROUSEL_FONTS = [28, 26, 24, 22, 20, 18, 16, 14]
const CAROUSEL_RADIUS = 2
// Per distance from the centre: horizontal shift of the card centre, scale, brightness (dimmed with a filter so overlapping cards stay opaque).
const CAROUSEL_SLOTS = [
  { x: 0, scale: 1, brightness: 1 },
  { x: 370, scale: 0.8, brightness: 0.7 },
  { x: 500, scale: 0.58, brightness: 0.45 },
] as const

function CarouselCard({ card, quest, position, offset, revealed, onClick }: {
  card: Card
  quest: Quest
  position: number
  offset: number
  revealed: boolean
  onClick: () => void
}) {
  const distance = Math.abs(offset)
  const visible = distance <= CAROUSEL_RADIUS
  const slot = CAROUSEL_SLOTS[Math.min(distance, CAROUSEL_RADIUS)]
  const centre = offset === 0
  const sprite = positionSprite(position)
  const font = fitFontSize(card.lines, quest.input.kind !== 'text', { width: CAROUSEL_CARD.width - CAROUSEL_CHROME.width, height: CAROUSEL_CARD.height - CAROUSEL_CHROME.height }, CAROUSEL_FONTS)
  return (
    <div
      role="button"
      tabIndex={-1}
      className="px-notch-thin"
      onClick={visible ? onClick : undefined}
      style={{
        position: 'absolute',
        left: '50%',
        top: 0,
        marginLeft: -CAROUSEL_CARD.width / 2,
        boxSizing: 'border-box',
        width: CAROUSEL_CARD.width,
        height: CAROUSEL_CARD.height,
        padding: '14px 22px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        background: 'var(--paper)',
        cursor: 'pointer',
        zIndex: 10 - Math.min(distance, 9),
        transform: `translateX(${Math.sign(offset) * slot.x}px) scale(${visible ? slot.scale : CAROUSEL_SLOTS[CAROUSEL_RADIUS].scale})`,
        opacity: visible ? 1 : 0,
        filter: `brightness(${slot.brightness})`,
        pointerEvents: visible ? 'auto' : 'none',
        transition: 'transform 300ms ease, opacity 300ms ease, filter 300ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: SPRITE_BOX.height, flex: 'none' }}>
        <div style={{ position: 'relative', width: SPRITE_BOX.width, height: SPRITE_BOX.height, flex: 'none' }}>
          <Sprite sheet={sprite.sheet} x={0} y={(SPRITE_BOX.height - sprite.height) / 2} scale={sprite.scale} />
        </div>
        <NamePlate name={card.name} revealed={revealed} />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: centre ? 'auto' : 'hidden' }}>
        <CardBody card={card} quest={quest} full={centre} fontSize={centre ? font : BODY_FONT} />
      </div>
    </div>
  )
}

function Carousel({ cards, quest, current, isRevealed, onSelect, onToggle }: {
  cards: Card[]
  quest: Quest
  current: number
  isRevealed: (card: Card) => boolean
  onSelect: (index: number) => void
  onToggle: (card: Card) => void
}) {
  if (cards.length === 0) {
    return <p style={{ margin: '200px 0 0', textAlign: 'center', fontSize: 28, color: '#ebede9' }}>아직 비어 있어요</p>
  }
  return (
    <>
      <div style={{ position: 'relative', height: CAROUSEL_HEIGHT }}>
        {cards.map((card, index) => (
          <CarouselCard
            key={card.personIndex}
            card={card}
            quest={quest}
            position={index}
            offset={cyclicOffset(index, current, cards.length)}
            revealed={isRevealed(card)}
            onClick={() => (index === current ? onToggle(card) : onSelect(index))}
          />
        ))}
      </div>
      <div className="display" style={{ textAlign: 'center', fontSize: 24, color: '#ebede9', marginTop: 10 }}>{current + 1} / {cards.length}</div>
    </>
  )
}

// Reveal state lives here, so the parent keys this component by quest id to reset it between questions.
export function QuestBoard({ data, quest, questNumber, questTotal, onPrev, onNext }: QuestBoardProps) {
  const cards = useMemo(() => buildCards(data, quest), [data, quest])
  const [revealAll, setRevealAll] = useState(false)
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set())
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const [view, setView] = useState<View>(readView)
  const [current, setCurrent] = useState(0)
  const answeredCards = useMemo(() => cards.filter((card) => card.answered), [cards])

  const toggleView = useCallback(() => {
    setView((value) => {
      const next = value === 'grid' ? 'carousel' : 'grid'
      writeView(next)
      return next
    })
  }, [])

  // In carousel mode the arrow keys rotate the cards; Space still reaches the show and changes the question.
  // The intercept hook only receives a direction, so a capture-phase listener remembers whether the key was Space.
  const lastKey = useRef('')
  useEffect(() => {
    const remember = (event: KeyboardEvent) => {
      lastKey.current = event.key
    }
    window.addEventListener('keydown', remember, true)
    return () => window.removeEventListener('keydown', remember, true)
  }, [])
  useStepIntercept((direction) => {
    if (view !== 'carousel' || lastKey.current === ' ') return false
    setCurrent((index) => rotate(index, direction === 'next' ? 1 : -1, answeredCards.length))
    return true
  })

  const toggle = useCallback((card: Card) => {
    setRevealed((prev) => {
      const next = new Set(prev)
      if (!next.delete(card.personIndex)) next.add(card.personIndex)
      return next
    })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if ((event.key === 'v' || event.key === 'V' || event.key === 'ㅍ') && !event.repeat) toggleView()
      if ((event.key === 'r' || event.key === 'R' || event.key === 'ㄱ') && !event.repeat) setRevealAll((value) => !value)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleView])

  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(#253a5e, #162238)' }} />
      <div className="panel px-notch" style={{ position: 'absolute', left: 40, top: 28, width: 1200, height: 76, flexDirection: 'row', alignItems: 'center', gap: 20, padding: '0 24px', boxSizing: 'border-box' }}>
        <div className="display" style={{ background: 'var(--gold)', border: '4px solid var(--ink)', padding: '6px 12px', fontSize: 26 }}>Q{questNumber}</div>
        <h2 className="display" style={{ margin: 0, fontSize: 34, fontWeight: 400, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{quest.prompt}</h2>
        <div className="display" style={{ fontSize: 28, color: 'var(--navy)' }}>{questNumber} / {questTotal}</div>
      </div>
      {view === 'carousel' && (
        <div style={{ position: 'absolute', left: 40, top: 130, width: 1200, height: 548 }}>
          <Carousel
            cards={answeredCards}
            quest={quest}
            current={current}
            isRevealed={(card) => revealAll || revealed.has(card.personIndex)}
            onSelect={setCurrent}
            onToggle={toggle}
          />
        </div>
      )}
      {view === 'grid' && <div style={{ position: 'absolute', left: 40, top: 130, width: 1200, height: 548, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: 24 }}>
        {cards.map((card, position) => (
          <CardTile
            key={card.personIndex}
            card={card}
            quest={quest}
            position={position}
            revealed={revealAll || revealed.has(card.personIndex)}
            hovered={hoverIndex === card.personIndex}
            onToggle={() => toggle(card)}
            onHover={(hovering) => setHoverIndex((current) => (hovering ? card.personIndex : current === card.personIndex ? null : current))}
          />
        ))}
      </div>}
      <div style={{ position: 'absolute', left: 40, right: 40, bottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <GoldButton size="sm" onClick={onPrev}>이전</GoldButton>
          <GoldButton size="sm" onClick={toggleView}>{view === 'grid' ? '캐러셀 보기' : '격자 보기'}</GoldButton>
        </div>
        <span style={{ fontSize: 18, color: '#ebede9', opacity: 0.8 }}>
          {view === 'grid'
            ? '카드에 마우스를 올리면 크게 보여요 · 클릭하면 이름 공개 · V 캐러셀 보기 · R 전체 공개'
            : '← → 로 카드 돌리기 · Space 다음 질문 · V 격자 보기 · R 전체 공개'}
        </span>
        <GoldButton size="sm" onClick={onNext}>다음</GoldButton>
      </div>
    </>
  )
}
