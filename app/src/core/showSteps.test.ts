import { describe, expect, it } from 'vitest'
import { buildSteps, findStep, stepKey } from './showSteps'

const counts = { quests: 2, awards: 3, mandalas: 1 }

describe('buildSteps', () => {
  it('orders start, then each chapter divider with its pages, then end', () => {
    expect(buildSteps(counts).map(stepKey)).toEqual([
      'start', 'chapter:0', 'quest:0', 'quest:1', 'chapter:1', 'award:0', 'award:1', 'award:2', 'chapter:2', 'mandala:0', 'end',
    ])
  })

  it('skips empty sections together with their chapter divider', () => {
    expect(buildSteps({ quests: 0, awards: 0, mandalas: 2 }).map(stepKey)).toEqual(['start', 'chapter:2', 'mandala:0', 'mandala:1', 'end'])
  })

  it('always begins with start and ends with end', () => {
    const steps = buildSteps({ quests: 0, awards: 0, mandalas: 0 })
    expect(steps).toEqual([{ kind: 'start' }, { kind: 'end' }])
  })
})

describe('stepKey', () => {
  it('formats every kind', () => {
    expect(stepKey({ kind: 'start' })).toBe('start')
    expect(stepKey({ kind: 'chapter', index: 1 })).toBe('chapter:1')
    expect(stepKey({ kind: 'quest', index: 3 })).toBe('quest:3')
    expect(stepKey({ kind: 'award', index: 0 })).toBe('award:0')
    expect(stepKey({ kind: 'mandala', index: 1 })).toBe('mandala:1')
    expect(stepKey({ kind: 'end' })).toBe('end')
  })
})

describe('findStep', () => {
  const steps = buildSteps(counts)

  it('returns 0 for null', () => {
    expect(findStep(steps, null)).toBe(0)
  })

  it('returns 0 for a key that does not exist', () => {
    expect(findStep(steps, 'award:5')).toBe(0)
    expect(findStep(steps, 'nonsense')).toBe(0)
  })

  it('returns the index of the matching step', () => {
    expect(findStep(steps, 'award:1')).toBe(6)
    expect(findStep(steps, 'end')).toBe(steps.length - 1)
  })
})
