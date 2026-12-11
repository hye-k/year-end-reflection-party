import { describe, expect, it } from 'vitest'
import { buildCards } from './cards'
import { findQuest } from './content'
import { emptyReflection, setAnswer, type ReflectionState } from './reflection'
import type { ResultsData } from './resultsData'

const quest = (id: string) => {
  const found = findQuest(id)
  if (!found) throw new Error(`missing quest ${id}`)
  return found
}

const NAMES = ['가', '나', '다', '라', '마', '바', '사', '아']

function makeData(names: string[], reflections: Record<string, ReflectionState> = {}): ResultsData {
  return {
    names,
    reflections,
    mandalas: {},
    snapshot: {},
    submissions: { reflection: {}, mandala: {} },
    events: [],
    warnings: [],
  }
}

const order = (data: ResultsData, id: string) => buildCards(data, quest(id)).map((card) => card.name)

describe('buildCards', () => {
  it('gives one line for a text quest and slotCount lines for a slots quest', () => {
    const state = setAnswer(setAnswer(emptyReflection(), 'warmup-food', ' hello '), 'first-tries', ['a', 'b'])
    const data = makeData(['가'], { 가: state })
    const text = buildCards(data, quest('warmup-food'))[0]
    const slots = buildCards(data, quest('first-tries'))[0]
    expect(text.lines).toEqual(['hello'])
    expect(slots.lines).toEqual(['a', 'b', '', '', ''])
  })

  it('marks an unanswered quest as not answered with blank lines', () => {
    const data = makeData(['가'], { 가: emptyReflection() })
    expect(buildCards(data, quest('warmup-food'))[0]).toMatchObject({ lines: [''], answered: false })
    expect(buildCards(data, quest('brag'))[0]).toMatchObject({ lines: ['', '', '', '', ''], answered: false })
  })

  it('still gives a card to a person without any draft', () => {
    const cards = buildCards(makeData(['가', '나']), quest('brag'))
    expect(cards).toHaveLength(2)
    expect(cards.every((card) => !card.answered)).toBe(true)
  })

  it('gives as many cards as names', () => {
    expect(buildCards(makeData(NAMES), quest('warmup-food'))).toHaveLength(NAMES.length)
  })

  it('returns the same order for identical input', () => {
    const data = makeData(NAMES)
    expect(order(data, 'warmup-food')).toEqual(order(data, 'warmup-food'))
  })

  it('shuffles differently for different quest ids', () => {
    const data = makeData(NAMES)
    expect(order(data, 'warmup-food')).not.toEqual(order(data, 'warmup-song'))
  })

  it('keeps personIndex equal to the index in names across quests', () => {
    const data = makeData(NAMES)
    for (const id of ['warmup-food', 'brag']) {
      for (const card of buildCards(data, quest(id))) expect(card.personIndex).toBe(NAMES.indexOf(card.name))
    }
  })

  it('does not depend on the order of names', () => {
    const permuted = [...NAMES].reverse()
    expect(order(makeData(permuted), 'warmup-food')).toEqual(order(makeData(NAMES), 'warmup-food'))
  })

  it('counts a partly filled slots answer as answered and keeps slot positions', () => {
    const state = setAnswer(emptyReflection(), 'first-tries', ['', 'b', '', 'd', ''])
    const card = buildCards(makeData(['가'], { 가: state }), quest('first-tries'))[0]
    expect(card.answered).toBe(true)
    expect(card.lines).toEqual(['', 'b', '', 'd', ''])
  })
})
