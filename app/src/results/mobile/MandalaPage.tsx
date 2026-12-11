import { useMemo, useState } from 'react'
import { getValueAt, MANDALA_CELL_TOTAL, mandalaProgress } from '../../core/mandala'
import type { ResultsData } from '../../core/resultsData'
import { isBlank } from '../../core/text'
import { mandalaOwners } from '../screens/mandalaOwners'

interface MandalaPageProps {
  data: ResultsData
  index: number
  total: number
}

const RANGE = [0, 1, 2]

function cellBackground(block: number, cell: number): string {
  if (block === 4 && cell === 4) return 'var(--gold)'
  if (block === 4 || cell === 4) return 'var(--stage)'
  return 'var(--field)'
}

// The parent keys this by person so an open cell does not carry over.
export function MandalaPage({ data, index, total }: MandalaPageProps) {
  const name = useMemo(() => mandalaOwners(data)[index] ?? '', [data, index])
  const state = data.mandalas[name]
  const filled = useMemo(() => (state ? mandalaProgress(state).filled : 0), [state])
  const [open, setOpen] = useState<{ block: number; cell: number } | null>(null)
  return (
    <>
      <div className="panel px-notch" style={{ flex: 'none', margin: '0 6px', padding: '12px 14px', gap: 6 }}>
        <div className="display" style={{ fontSize: 14, color: 'var(--navy)' }}>2027 시즌 훈련표 · {index + 1}/{total}</div>
        <div className="display" style={{ alignSelf: 'flex-start', background: 'var(--gold)', border: '3px solid var(--ink)', padding: '4px 12px', fontSize: 24 }}>{name}</div>
        <div style={{ fontSize: 14 }}>채운 칸 {filled} / {MANDALA_CELL_TOTAL} · 칸을 누르면 그 블록을 크게 보여요</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 10px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, maxWidth: 480, margin: '0 auto' }}>
          {state &&
            RANGE.flatMap((blockRow) =>
              RANGE.map((blockCol) => {
                const block = blockRow * 3 + blockCol
                return (
                  <div key={block} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
                    {RANGE.flatMap((row) =>
                      RANGE.map((col) => {
                        const cell = row * 3 + col
                        const text = getValueAt(state, block, cell)
                        const empty = isBlank(text)
                        return (
                          <button
                            key={cell}
                            type="button"
                            aria-label={empty ? '빈 칸' : text}
                            aria-disabled={empty}
                            onClick={empty ? undefined : () => setOpen({ block, cell })}
                            style={{ aspectRatio: '1', minWidth: 0, padding: 1, border: '2px solid var(--ink)', borderRadius: 0, background: cellBackground(block, cell), opacity: empty ? 0.35 : 1, overflow: 'hidden', font: 'inherit', fontSize: 9, lineHeight: 1.15, color: 'var(--ink)', cursor: empty ? 'default' : 'pointer' }}
                          >
                            <span style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 4, overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'keep-all' }}>{text}</span>
                          </button>
                        )
                      }),
                    )}
                  </div>
                )
              }),
            )}
        </div>
      </div>
      {open !== null && state && (
        <div role="dialog" aria-modal="true" onClick={() => setOpen(null)} style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(9, 10, 20, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
          <div className="px-notch" onClick={(event) => event.stopPropagation()} style={{ boxSizing: 'border-box', width: '100%', maxHeight: '86%', overflowY: 'auto', padding: '16px 12px 14px', background: 'var(--paper)', color: 'var(--ink)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
              {RANGE.flatMap((row) =>
                RANGE.map((col) => {
                  const cell = row * 3 + col
                  const text = getValueAt(state, open.block, cell)
                  return (
                    <div
                      key={cell}
                      style={{ boxSizing: 'border-box', minHeight: 96, padding: 6, border: '3px solid var(--ink)', background: cellBackground(open.block, cell), opacity: isBlank(text) ? 0.35 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 15, lineHeight: 1.3, overflowWrap: 'anywhere', wordBreak: 'keep-all', boxShadow: cell === open.cell ? '0 0 0 4px var(--orange)' : undefined }}
                    >
                      {text}
                    </div>
                  )
                }),
              )}
            </div>
            <button type="button" className="link-btn" onClick={() => setOpen(null)} style={{ display: 'block', margin: '14px auto 0', fontSize: 16 }}>닫기</button>
          </div>
        </div>
      )}
    </>
  )
}
