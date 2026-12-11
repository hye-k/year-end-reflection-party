import { describe, expect, it } from 'vitest'
import { emptyReflection, setAnswer, type ReflectionState } from './reflection'
import { hasText, textStatsOf } from './textStats'

const FAMILY = '👨‍👩‍👧'

function withBrag(slots: string[]): ReflectionState {
  return setAnswer(emptyReflection(), 'brag', slots)
}

describe('textStatsOf', () => {
  it('gives zeros for an empty state', () => {
    expect(textStatsOf(emptyReflection())).toEqual({ totalChars: 0, bragChars: 0, answeredCount: 0 })
  })

  it('sums text answers and slot answers into totalChars', () => {
    const state = setAnswer(withBrag(['abc', 'de']), 'warmup-food', 'xyz')
    expect(textStatsOf(state).totalChars).toBe(8)
  })

  it('ignores outer whitespace but counts an inner newline', () => {
    const state = setAnswer(emptyReflection(), 'warmup-food', '  \n ab\ncd \n ')
    expect(textStatsOf(state).totalChars).toBe(5)
  })

  it('counts an emoji or ZWJ sequence as one character', () => {
    const state = setAnswer(emptyReflection(), 'warmup-food', `a❤️${FAMILY}`)
    expect(textStatsOf(state).totalChars).toBe(3)
  })

  it('keeps bragChars to the brag slots only, included in totalChars', () => {
    const state = setAnswer(withBrag(['aa', 'bbb', '', '', '']), 'warmup-food', 'zzzz')
    const stats = textStatsOf(state)
    expect(stats.bragChars).toBe(5)
    expect(stats.totalChars).toBe(9)
  })

  it('counts a partly filled slots question as answered and blank text as not', () => {
    const state = setAnswer(withBrag(['a', '', '', '', '']), 'warmup-food', ' \n ')
    expect(textStatsOf(state).answeredCount).toBe(1)
  })

  it('ignores answers whose id is not a quest', () => {
    const state: ReflectionState = { answers: { nope: 'abcdef' }, skipped: [] }
    expect(textStatsOf(state)).toEqual({ totalChars: 0, bragChars: 0, answeredCount: 0 })
  })
})

describe('hasText', () => {
  it('is true for any non-blank text or slot', () => {
    expect(hasText('abc')).toBe(true)
    expect(hasText(['', ' ', 'x'])).toBe(true)
  })

  it('is false for blank, missing, empty-slot and malformed answers', () => {
    expect(hasText('  ')).toBe(false)
    expect(hasText(undefined)).toBe(false)
    expect(hasText(['', '  '])).toBe(false)
    expect(hasText([1, null])).toBe(false)
    expect(hasText(42)).toBe(false)
  })
})
