import { describe, expect, it } from 'vitest'
import { cyclicOffset, rotate } from './carousel'

describe('rotate', () => {
  it('wraps past both ends', () => {
    expect(rotate(4, 1, 5)).toBe(0)
    expect(rotate(0, -1, 5)).toBe(4)
    expect(rotate(0, -7, 5)).toBe(3)
  })
  it('handles an empty ring', () => {
    expect(rotate(0, 1, 0)).toBe(0)
  })
})

describe('cyclicOffset', () => {
  it('is zero for the centre and signed for neighbours', () => {
    expect(cyclicOffset(2, 2, 8)).toBe(0)
    expect(cyclicOffset(3, 2, 8)).toBe(1)
    expect(cyclicOffset(1, 2, 8)).toBe(-1)
  })
  it('wraps around the ends', () => {
    expect(cyclicOffset(0, 7, 8)).toBe(1)
    expect(cyclicOffset(7, 0, 8)).toBe(-1)
    expect(cyclicOffset(1, 7, 8)).toBe(2)
  })
  it('gives every card of the ring a distinct offset', () => {
    for (const count of [1, 2, 3, 4, 7, 8]) {
      const offsets = Array.from({ length: count }, (_, i) => cyclicOffset(i, 0, count))
      expect(new Set(offsets).size).toBe(count)
    }
  })
  it('puts the single other card of a pair on the right', () => {
    expect(cyclicOffset(1, 0, 2)).toBe(1)
    expect(cyclicOffset(0, 1, 2)).toBe(1)
  })
})
