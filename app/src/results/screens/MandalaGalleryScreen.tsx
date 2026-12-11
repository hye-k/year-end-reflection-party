import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getValueAt, MANDALA_CELL_TOTAL, mandalaProgress } from '../../core/mandala'
import type { ResultsData } from '../../core/resultsData'
import { isBlank } from '../../core/text'
import { GoldButton } from '../../ui/GoldButton'
import { useStepIntercept } from '../stepIntercept'
import { mandalaOwners } from './mandalaOwners'

interface MandalaGalleryScreenProps {
  data: ResultsData
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
}

const CELL = 64
const CELL_GAP = 3
const BLOCK_GAP = 10
const BLOCK = CELL * 3 + CELL_GAP * 2
const GRID = BLOCK * 3 + BLOCK_GAP * 2
const RANGE = [0, 1, 2]

interface OpenCell {
  owner: string
  block: number
  cell: number
}

function cellBackground(block: number, cell: number): string {
  if (block === 4 && cell === 4) return 'var(--gold)'
  if (block === 4 || cell === 4) return 'var(--stage)'
  return 'var(--field)'
}

function Cell({ block, cell, text, onOpen }: { block: number; cell: number; text: string; onOpen: () => void }) {
  const empty = isBlank(text)
  return (
    <button
      type="button"
      onClick={empty ? undefined : onOpen}
      aria-disabled={empty}
      style={{
        boxSizing: 'border-box',
        width: CELL,
        height: CELL,
        padding: 3,
        border: '3px solid var(--ink)',
        borderRadius: 0,
        background: cellBackground(block, cell),
        opacity: empty ? 0.35 : 1,
        cursor: empty ? 'default' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        font: 'inherit',
        fontSize: 14,
        lineHeight: 1.2,
        textAlign: 'center',
        color: 'var(--ink)',
        overflow: 'hidden',
      }}
    >
      <span style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'keep-all', minWidth: 0 }}>{text}</span>
    </button>
  )
}

// Enlarged view of the 3x3 block a tapped cell belongs to; the tapped cell is outlined.
function BlockModal({ texts, block, focus, onClose }: { texts: string[]; block: number; focus: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ position: 'absolute', inset: 0, background: 'rgba(9, 10, 20, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
    >
      <div
        className="px-notch"
        ref={ref}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        style={{ outline: 'none', boxSizing: 'border-box', width: 720, maxHeight: 700, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18, padding: '28px 30px 22px', background: 'var(--paper)' }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {texts.map((text, cell) => (
            <div
              key={cell}
              style={{ boxSizing: 'border-box', minHeight: 150, padding: 10, border: '3px solid var(--ink)', background: cellBackground(block, cell), opacity: isBlank(text) ? 0.35 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 24, lineHeight: 1.3, overflowWrap: 'anywhere', wordBreak: 'keep-all', boxShadow: cell === focus ? '0 0 0 5px var(--orange)' : undefined }}
            >
              {text}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, color: '#6b5f3d' }}>Esc 또는 바깥을 눌러 닫기</span>
          <GoldButton size="sm" onClick={onClose}>닫기</GoldButton>
        </div>
      </div>
    </div>
  )
}

// The parent should key this by person so an open popup does not carry over.
export function MandalaGalleryScreen({ data, index, total, onPrev, onNext }: MandalaGalleryScreenProps) {
  const owners = useMemo(() => mandalaOwners(data), [data])
  const name = owners[index] ?? ''
  const state = data.mandalas[name]
  const filled = useMemo(() => (state ? mandalaProgress(state).filled : 0), [state])
  const [open, setOpen] = useState<OpenCell | null>(null)

  const close = useCallback(() => setOpen(null), [])

  useStepIntercept(() => {
    if (open === null) return false
    close()
    return true
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const openTexts = open && open.owner === name && state ? RANGE.flatMap((row) => RANGE.map((col) => getValueAt(state, open.block, row * 3 + col))) : null

  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(#253a5e, #162238)' }} />
      <div className="panel px-notch" style={{ position: 'absolute', left: 40, top: 40, width: 400, boxSizing: 'border-box', padding: '28px 28px 32px', gap: 20, alignItems: 'stretch' }}>
        <div className="display" style={{ fontSize: 22, color: 'var(--navy)' }}>2027 시즌 훈련표</div>
        <div className="display" style={{ background: 'var(--gold)', border: '4px solid var(--ink)', padding: '10px 16px', fontSize: 40, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
        <div className="display" style={{ fontSize: 30, color: 'var(--navy)' }}>{index + 1} / {total}</div>
        <p style={{ margin: 0, fontSize: 20 }}>채운 칸 {filled} / {MANDALA_CELL_TOTAL}</p>
      </div>
      <div style={{ position: 'absolute', left: 1240 - GRID, top: 28, width: GRID, height: GRID, display: 'grid', gridTemplateColumns: `repeat(3, ${BLOCK}px)`, gap: BLOCK_GAP }}>
        {state &&
          RANGE.flatMap((blockRow) =>
            RANGE.map((blockCol) => {
              const block = blockRow * 3 + blockCol
              return (
                <div key={block} style={{ display: 'grid', gridTemplateColumns: `repeat(3, ${CELL}px)`, gap: CELL_GAP }}>
                  {RANGE.flatMap((row) =>
                    RANGE.map((col) => {
                      const cell = row * 3 + col
                      const text = getValueAt(state, block, cell)
                      return <Cell key={cell} block={block} cell={cell} text={text} onOpen={() => setOpen({ owner: name, block, cell })} />
                    }),
                  )}
                </div>
              )
            }),
          )}
      </div>
      <div style={{ position: 'absolute', left: 40, right: 40, bottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <GoldButton size="sm" onClick={onPrev}>이전</GoldButton>
        <span style={{ fontSize: 18, color: '#ebede9', opacity: 0.8 }}>칸을 누르면 그 칸이 속한 3x3 블록을 크게 봐요 · ← → 이동</span>
        <GoldButton size="sm" onClick={onNext}>다음</GoldButton>
      </div>
      {open && openTexts && <BlockModal texts={openTexts} block={open.block} focus={open.cell} onClose={close} />}
    </>
  )
}
