import { describe, expect, it } from 'vitest'
import { fitFontSize } from './fitFont'

const CHOICES = [26, 22, 20, 18, 16, 14]

describe('fitFontSize', () => {
  it('uses the largest font for short text', () => {
    expect(fitFontSize(['짧은 답'], false, { width: 400, height: 300 }, CHOICES)).toBe(26)
  })
  it('shrinks for long text', () => {
    const font = fitFontSize(['가'.repeat(400)], false, { width: 400, height: 300 }, CHOICES)
    expect(font).toBeLessThan(26)
  })
  it('falls back to the smallest font when nothing fits', () => {
    expect(fitFontSize(['가'.repeat(5000)], false, { width: 400, height: 300 }, CHOICES)).toBe(14)
  })
  it('counts explicit line breaks', () => {
    expect(fitFontSize(Array(30).fill('a').join('\n').split('\n'), false, { width: 400, height: 100 }, CHOICES)).toBe(14)
  })
})
