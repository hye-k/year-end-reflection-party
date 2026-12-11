import { useState, type ReactNode } from 'react'
import type { AwardPanel, AwardScreen, RankedEntry } from '../../core/awards'
import { podiumOrder } from '../../core/awardFormat'
import type { ResultsData } from '../../core/resultsData'
import { Confetti } from '../../ui/Confetti'
import { Sprite } from '../../ui/Sprite'
import { extraText, subjectLabel, valueText } from '../awardLines'
import { AWARD_TEXTS } from '../awardText'
import { SPRITE_BOX, spriteForPerson } from '../personSprites'

interface AwardPageProps {
  screen: AwardScreen
  data: ResultsData
  now: Date
}

const RANK_COLORS: Record<number, string> = { 1: 'var(--gold)', 2: '#cdd6de', 3: '#d9955a' }
// Pillar heights by dense rank position (1st, 2nd, 3rd), as a share of the screen height so tall phones fill up.
const PILLAR_VH = [30, 22, 15]
const HIDDEN = '? ? ?'
const ELLIPSIS = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

function PersonSprite({ personIndex, scale = 1, hidden }: { personIndex: number; scale?: number; hidden: boolean }) {
  const sprite = spriteForPerson(personIndex)
  return (
    <div style={{ position: 'relative', width: SPRITE_BOX.width * scale, height: SPRITE_BOX.height * scale, flex: 'none', filter: hidden ? 'brightness(0)' : undefined }}>
      <Sprite sheet={sprite.sheet} x={(SPRITE_BOX.width * scale - sprite.width * scale) / 2} y={(SPRITE_BOX.height * scale - sprite.height * scale) / 2} scale={sprite.scale * scale} />
    </div>
  )
}

function Column({ screen, panelKey, entry, rankIndex, data, now, revealed, solo, wide }: { screen: AwardScreen; panelKey: string; entry: RankedEntry; rankIndex: number; data: ResultsData; now: Date; revealed: boolean; solo: boolean; wide: boolean }) {
  const extra = revealed ? extraText(screen.id, panelKey, entry) : null
  return (
    <div style={{ width: wide ? '100%' : `${100 / 3}%`, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
      <PersonSprite personIndex={data.names.indexOf(entry.subject)} scale={solo ? 1.5 : 1} hidden={!revealed} />
      <div className="display" style={{ maxWidth: '100%', fontSize: solo ? 40 : 22, color: '#eaf3ff', ...ELLIPSIS }}>{revealed ? entry.subject : '?'}</div>
      <div className="display" style={{ maxWidth: '100%', textAlign: 'center', fontSize: solo ? 24 : 16, lineHeight: 1.25, color: 'var(--gold)' }}>{revealed ? valueText(screen, panelKey, entry, now) : '?'}</div>
      <div style={{ minHeight: 16, fontSize: 12, color: '#b9cde4', textAlign: 'center' }}>{extra}</div>
      <div
        className="display"
        style={{ boxSizing: 'border-box', width: solo ? '72%' : '100%', height: solo ? '10vh' : `${PILLAR_VH[rankIndex] ?? PILLAR_VH[2]}vh`, minHeight: 56, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 8, fontSize: 40, background: RANK_COLORS[entry.rank] ?? '#e6e9ea', boxShadow: '0 -4px 0 0 var(--ink), -4px 0 0 0 var(--ink), 4px 0 0 0 var(--ink), inset -8px 0 0 0 rgba(9, 10, 20, 0.16)' }}
      >
        {solo ? null : entry.rank}
      </div>
    </div>
  )
}

function Podium({ screen, panel, data, now, shown }: { screen: AwardScreen; panel: AwardPanel; data: ResultsData; now: Date; shown: number }) {
  const ranks = Array.from(new Set(panel.entries.map((entry) => entry.rank))).sort((a, b) => a - b)
  // The reveal runs from the worst rank to the winner.
  const revealedRanks = new Set([...ranks].reverse().slice(0, shown))
  const sorted = [...panel.entries].sort((a, b) => a.rank - b.rank)
  const solo = sorted.length === 1
  // Up to three people stand side by side (2nd-1st-3rd); with more ties they wrap onto further rows.
  const ordered = sorted.length <= 3 ? podiumOrder(sorted) : sorted
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', rowGap: 24, columnGap: 0, width: '100%', padding: '0 8px', boxSizing: 'border-box' }}>
      {ordered.map((entry) => (
        <Column key={entry.subject} screen={screen} panelKey={panel.key} entry={entry} rankIndex={ranks.indexOf(entry.rank)} data={data} now={now} revealed={revealedRanks.has(entry.rank)} solo={solo} wide={solo} />
      ))}
    </div>
  )
}

function PanelBlock({ screen, panel, data, now, showTitle, revealed }: { screen: AwardScreen; panel: AwardPanel; data: ResultsData; now: Date; showTitle: boolean; revealed: boolean }) {
  const text = AWARD_TEXTS[screen.id].panels[panel.key]
  const entries = [...panel.entries].sort((a, b) => a.rank - b.rank)
  const isQuest = screen.id === 'questDifficulty'
  const single = entries.length === 1
  const valueTexts = entries.map((entry) => valueText(screen, panel.key, entry, now))
  // Tied winners share one value line when their values read the same.
  const sharedValue = valueTexts.every((value) => value === valueTexts[0])
  const value = (line: string, size: number) => <div className="display" style={{ fontSize: size, color: 'var(--orange)', textShadow: '0 2px 0 var(--ink)', textAlign: 'center' }}>{line}</div>
  return (
    <section className="px-notch-thin" style={{ flex: '1 0 auto', background: 'var(--panel)', color: 'var(--ink)', padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
      {showTitle && <div className="display" style={{ background: 'var(--ink)', color: 'var(--gold)', padding: '4px 14px', fontSize: 18 }}>{text.title}</div>}
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: '#3d5668', wordBreak: 'keep-all', overflowWrap: 'break-word' }}>{text.description}</p>
      <div style={{ flex: '1 0 auto', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {!revealed ? (
          <div className="display" style={{ fontSize: 40, color: '#3d5668', letterSpacing: 6 }}>{HIDDEN}</div>
        ) : entries.length === 0 ? (
          <div className="display" style={{ fontSize: 22, color: '#3d5668' }}>해당자 없음</div>
        ) : isQuest ? (
          <>
            {entries.map((entry) => (
              <div key={entry.subject} className="display" style={{ fontSize: single ? 22 : 17, lineHeight: 1.3, overflowWrap: 'anywhere', wordBreak: 'keep-all' }}>{subjectLabel(screen.id, entry.subject)}</div>
            ))}
            {value(valueTexts[0], 26)}
            {extraText(screen.id, panel.key, entries[0]) && <div style={{ fontSize: 13, color: '#4d6a7a' }}>{extraText(screen.id, panel.key, entries[0])}</div>}
          </>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: '8px 18px', width: '100%' }}>
              {entries.map((entry, index) => {
                const extra = extraText(screen.id, panel.key, entry)
                return (
                  <div key={entry.subject} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, maxWidth: '100%' }}>
                    <PersonSprite personIndex={data.names.indexOf(entry.subject)} hidden={false} />
                    <div className="display" style={{ fontSize: single ? 26 : 22, maxWidth: '100%', ...ELLIPSIS }}>{entry.subject}</div>
                    {!sharedValue && value(valueTexts[index], 18)}
                    {extra && <div style={{ fontSize: 13, color: '#4d6a7a' }}>{extra}</div>}
                  </div>
                )
              })}
            </div>
            {sharedValue && value(valueTexts[0], entries[0].value === null ? 20 : 24)}
          </>
        )}
      </div>
    </section>
  )
}

// Reveal state lives here, so the parent keys this component by screen id to start every award hidden.
export function AwardPage({ screen, data, now }: AwardPageProps) {
  const text = AWARD_TEXTS[screen.id]
  const dual = screen.panels.length > 1
  const panelOrder = Object.keys(text.panels)
  const panels = [...screen.panels].sort((a, b) => panelOrder.indexOf(a.key) - panelOrder.indexOf(b.key))
  const rankCount = dual ? 1 : new Set(screen.panels[0].entries.map((entry) => entry.rank)).size
  const [shown, setShown] = useState(0)
  const [bursts, setBursts] = useState(0)
  const done = shown >= rankCount

  const reveal = () => {
    if (done) return
    setShown(shown + 1)
    setBursts(bursts + 1)
  }
  const hint = done ? '' : rankCount > 1 && shown > 0 ? '화면을 눌러 다음 순위를 공개해요' : '화면을 눌러 공개해요'

  return (
    <>
      <h2 className="display" style={{ flex: 'none', margin: 0, padding: '0 14px', textAlign: 'center', fontSize: dual ? 26 : 30, lineHeight: 1.25, fontWeight: 400, color: 'var(--gold)', textShadow: '0 4px 0 var(--ink)' }}>{text.title}</h2>
      {!dual && <p style={{ flex: 'none', margin: 0, padding: '0 18px', textAlign: 'center', fontSize: 16, lineHeight: 1.45, color: '#eaf3ff', wordBreak: 'keep-all', overflowWrap: 'break-word' }}>{text.panels.main.description}</p>}
      <Tappable enabled={!done} onTap={reveal}>
        {dual ? (
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 6px 8px' }}>
            {panels.map((panel) => (
              <PanelBlock key={panel.key} screen={screen} panel={panel} data={data} now={now} showTitle revealed={done} />
            ))}
          </div>
        ) : screen.panels[0].entries.length === 0 ? (
          <div className="display" style={{ margin: 'auto', fontSize: 24 }}>해당자 없음</div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center' }}>
            <Podium screen={screen} panel={screen.panels[0]} data={data} now={now} shown={shown} />
          </div>
        )}
      </Tappable>
      <div style={{ flex: 'none', minHeight: 18, textAlign: 'center', fontSize: 14, color: '#ebede9' }}>{hint}</div>
      {/* One burst per tap; a burst removes itself when it has fallen, and a new tap adds to the ones still falling. */}
      {Array.from({ length: bursts }, (_, i) => <Confetti key={i} fixed />)}
    </>
  )
}

function Tappable({ enabled, onTap, children }: { enabled: boolean; onTap: () => void; children: ReactNode }) {
  return (
    <div
      role={enabled ? 'button' : undefined}
      tabIndex={enabled ? 0 : undefined}
      onClick={onTap}
      onKeyDown={(event) => {
        if (enabled && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onTap()
        }
      }}
      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', cursor: enabled ? 'pointer' : 'default' }}
    >
      {children}
    </div>
  )
}
