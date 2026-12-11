import { useState, type CSSProperties } from 'react'
import type { AwardPanel, AwardScreen as AwardScreenData, RankedEntry } from '../../core/awards'
import { podiumOrder } from '../../core/awardFormat'
import type { ResultsData } from '../../core/resultsData'
import { GoldButton } from '../../ui/GoldButton'
import { Confetti } from '../../ui/Confetti'
import { Sprite } from '../../ui/Sprite'
import { extraText, subjectLabel, valueText } from '../awardLines'
import { AWARD_TEXTS } from '../awardText'
import { SPRITE_BOX, spriteForPerson } from '../personSprites'
import { useStepIntercept } from '../stepIntercept'

interface AwardScreenProps {
  screen: AwardScreenData
  data: ResultsData
  now: Date
  onPrev: () => void
  onNext: () => void
}

const RANK_COLORS: Record<number, string> = { 1: 'var(--gold)', 2: '#cdd6de', 3: '#d9955a' }
const HIDDEN = '? ? ?'
// Pillar heights by dense rank position (1st, 2nd, 3rd); tied ranks share a height.
const PILLAR_HEIGHTS = [190, 140, 100]
const PODIUM_WIDTH = 1040

function PersonSprite({ personIndex, scale }: { personIndex: number; scale?: number }) {
  const sprite = spriteForPerson(personIndex)
  const factor = scale ?? 1
  return (
    <div style={{ position: 'relative', width: SPRITE_BOX.width * factor, height: SPRITE_BOX.height * factor, flex: 'none' }}>
      <Sprite sheet={sprite.sheet} x={0} y={(SPRITE_BOX.height * factor - sprite.height * factor) / 2} scale={sprite.scale * factor} />
    </div>
  )
}

function Pillar({ screen, panelKey, entry, rankIndex, width, compact, data, now, revealed }: { screen: AwardScreenData; panelKey: string; entry: RankedEntry; rankIndex: number; width: number; compact: boolean; data: ResultsData; now: Date; revealed: boolean }) {
  const extra = revealed ? extraText(screen.id, panelKey, entry) : null
  const color = RANK_COLORS[entry.rank] ?? '#e6e9ea'
  const personIndex = data.names.indexOf(entry.subject)
  return (
    <div style={{ width, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
      <div style={revealed ? undefined : { filter: 'brightness(0)' }}>
        <PersonSprite personIndex={personIndex} />
      </div>
      <div className="display" style={{ maxWidth: '100%', fontSize: compact ? 26 : 40, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#eaf3ff' }}>
        {revealed ? entry.subject : '?'}
      </div>
      <div className="display" style={{ maxWidth: '100%', fontSize: compact || entry.value === null ? 20 : 28, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--gold)' }}>
        {revealed ? valueText(screen, panelKey, entry, now) : '?'}
      </div>
      <div style={{ height: compact ? 18 : 22, fontSize: compact ? 14 : 18, color: '#b9cde4', whiteSpace: 'nowrap' }}>{extra}</div>
      <div
        className="display"
        style={{ boxSizing: 'border-box', width: '100%', height: PILLAR_HEIGHTS[rankIndex] ?? PILLAR_HEIGHTS[2], display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 10, fontSize: 56, background: color, boxShadow: '0 -4px 0 0 var(--ink), -4px 0 0 0 var(--ink), 4px 0 0 0 var(--ink), inset -10px 0 0 0 rgba(9, 10, 20, 0.16)' }}
      >
        {entry.rank}
      </div>
    </div>
  )
}

function Podium({ screen, panel, data, now, shown }: { screen: AwardScreenData; panel: AwardPanel; data: ResultsData; now: Date; shown: number }) {
  const ranks = Array.from(new Set(panel.entries.map((entry) => entry.rank))).sort((a, b) => a - b)
  // The reveal runs from the worst rank to the winner.
  const revealedRanks = new Set([...ranks].reverse().slice(0, shown))
  const ordered = podiumOrder([...panel.entries].sort((a, b) => a.rank - b.rank))
  const compact = ordered.length > 3
  const gap = compact ? 16 : 36
  const width = Math.min(280, Math.floor((PODIUM_WIDTH - gap * (ordered.length - 1)) / ordered.length))
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 215, bottom: 70, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap }}>
      {ordered.map((entry) => (
        <Pillar key={entry.subject} screen={screen} panelKey={panel.key} entry={entry} rankIndex={ranks.indexOf(entry.rank)} width={width} compact={compact} data={data} now={now} revealed={revealedRanks.has(entry.rank)} />
      ))}
    </div>
  )
}

function PersonCard({ screen, panelKey, entry, data, single, revealed }: { screen: AwardScreenData; panelKey: string; entry: RankedEntry; data: ResultsData; single: boolean; revealed: boolean }) {
  const extra = revealed ? extraText(screen.id, panelKey, entry) : null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0, maxWidth: '100%' }}>
      <PersonSprite personIndex={data.names.indexOf(entry.subject)} scale={single ? 1.5 : 1} />
      <div className="display" style={{ fontSize: single ? 60 : 30, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{entry.subject}</div>
      {extra && <div style={{ fontSize: 20, color: '#4d6a7a' }}>{extra}</div>}
    </div>
  )
}

function Pane({ screen, panel, data, now, revealed }: { screen: AwardScreenData; panel: AwardPanel; data: ResultsData; now: Date; revealed: boolean }) {
  const text = AWARD_TEXTS[screen.id].panels[panel.key]
  const entries = panel.entries
  const isQuest = screen.id === 'questDifficulty'
  const single = entries.length === 1
  const valueTexts = entries.map((entry) => valueText(screen, panel.key, entry, now))
  // Tied winners share one value line when their values read the same.
  const sharedValue = valueTexts.every((value) => value === valueTexts[0])
  const questStyle: CSSProperties = single
    ? { fontSize: 36, lineHeight: 1.3, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'keep-all' }
    : { fontSize: 22, lineHeight: 1.3, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'keep-all' }
  const valueStyle: CSSProperties = { fontSize: 44, color: 'var(--orange)', textShadow: '0 3px 0 var(--ink)' }
  return (
    <div className="px-notch" style={{ boxSizing: 'border-box', background: 'var(--panel)', padding: '26px 30px 28px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
      <div className="display" style={{ fontSize: isQuest ? 28 : 34, background: 'var(--ink)', color: 'var(--gold)', padding: '8px 20px' }}>{text.title}</div>
      <div style={{ fontSize: 22, lineHeight: 1.4, color: '#3d5668', minHeight: 62 }}>{text.description}</div>
      <div style={{ flex: 1, minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {!revealed ? (
          <div className="display" style={{ fontSize: 60, color: '#3d5668', letterSpacing: 8 }}>{HIDDEN}</div>
        ) : entries.length === 0 ? (
          <div className="display" style={{ fontSize: 36, color: '#3d5668' }}>해당자 없음</div>
        ) : isQuest ? (
          <>
            {entries.map((entry) => (
              <div key={entry.subject} className="display" style={questStyle}>{subjectLabel(screen.id, entry.subject)}</div>
            ))}
            <div className="display" style={valueStyle}>{valueTexts[0]}</div>
            {extraText(screen.id, panel.key, entries[0]) && <div style={{ fontSize: 20, color: '#4d6a7a' }}>{extraText(screen.id, panel.key, entries[0])}</div>}
          </>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: '8px 22px', width: '100%' }}>
              {entries.map((entry, index) => (
                <div key={entry.subject} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '100%' }}>
                  <PersonCard screen={screen} panelKey={panel.key} entry={entry} data={data} single={single} revealed />
                  {!sharedValue && <div className="display" style={{ ...valueStyle, fontSize: 26 }}>{valueTexts[index]}</div>}
                </div>
              ))}
            </div>
            {sharedValue && <div className="display" style={{ ...valueStyle, fontSize: entries[0].value === null ? 34 : 44 }}>{valueTexts[0]}</div>}
          </>
        )}
      </div>
    </div>
  )
}

// Reveal state lives here, so the parent keys this component by screen id to start every award hidden.
export function AwardScreen({ screen, data, now, onPrev, onNext }: AwardScreenProps) {
  const text = AWARD_TEXTS[screen.id]
  const dual = screen.panels.length > 1
  // Left-to-right follows the title ("쉽게 / 어렵게"), whatever order core/awards.ts lists the panels in.
  const panelOrder = Object.keys(text.panels)
  const groupCount = dual ? 1 : new Set(screen.panels[0].entries.map((entry) => entry.rank)).size
  const [shown, setShown] = useState(0)
  const [bursts, setBursts] = useState(0)
  const done = shown >= groupCount

  useStepIntercept((direction) => {
    if (direction !== 'next' || done) return false
    setShown(shown + 1)
    setBursts(bursts + 1)
    return true
  })

  const hint = done ? '→ 다음 상으로' : dual ? '→ 또는 Space로 공개' : (shown === 0 ? '→ 또는 Space로 공개' : '→ 또는 Space로 다음 순위 공개')

  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(#253a5e, #162238)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: dual ? 54 : 44, textAlign: 'center' }}>
        <h2 className="display" style={{ margin: 0, fontSize: 58, fontWeight: 400, color: 'var(--gold)', textShadow: '0 5px 0 var(--ink), 4px 5px 0 var(--ink), -4px 5px 0 var(--ink)' }}>{text.title}</h2>
        {!dual && <p style={{ margin: '18px auto 0', maxWidth: 820, fontSize: 26, lineHeight: 1.4, color: '#eaf3ff' }}>{text.panels.main.description}</p>}
      </div>
      {!dual && (
        <div style={{ position: 'absolute', right: 70, top: 40, width: 80, height: 160 }}>
          <Sprite sheet="chest" col={done ? 2 : 0} row={0} x={0} y={0} scale={5} />
        </div>
      )}
      {dual ? (
        <div style={{ position: 'absolute', left: 90, right: 90, top: 170, bottom: 90, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 54 }}>
          {[...screen.panels].sort((a, b) => panelOrder.indexOf(a.key) - panelOrder.indexOf(b.key)).map((panel) => (
            <Pane key={panel.key} screen={screen} panel={panel} data={data} now={now} revealed={done} />
          ))}
        </div>
      ) : (
        <Podium screen={screen} panel={screen.panels[0]} data={data} now={now} shown={shown} />
      )}
      {/* One burst per reveal; a burst removes itself when it has fallen, and a new reveal adds to the ones still falling. */}
      {Array.from({ length: bursts }, (_, i) => <Confetti key={i} />)}
      <div style={{ position: 'absolute', left: 40, right: 40, bottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <GoldButton size="sm" onClick={onPrev}>이전</GoldButton>
        <span style={{ fontSize: 18, color: '#ebede9', opacity: 0.8 }}>{hint}</span>
        <GoldButton size="sm" onClick={onNext}>다음</GoldButton>
      </div>
    </>
  )
}
