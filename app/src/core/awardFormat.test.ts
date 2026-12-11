import { describe, expect, it } from 'vitest'
import { formatDuration, formatKstDateTime, formatPeakHour, formatValue, podiumOrder } from './awardFormat'

describe('formatDuration', () => {
  it('uses the two largest units', () => {
    expect(formatDuration(2303555)).toBe('26일 16시간')
    expect(formatDuration(26112)).toBe('7시간 15분')
    expect(formatDuration(80)).toBe('1분 20초')
    expect(formatDuration(41)).toBe('41초')
  })
  it('drops a zero second unit', () => {
    expect(formatDuration(3600)).toBe('1시간')
    expect(formatDuration(86400 + 30)).toBe('1일')
    expect(formatDuration(120)).toBe('2분')
  })
  it('handles zero and fractions', () => {
    expect(formatDuration(0)).toBe('0초')
    expect(formatDuration(41.9)).toBe('41초')
  })
})

describe('formatKstDateTime', () => {
  it('adds nine hours to UTC', () => {
    expect(formatKstDateTime(Date.parse('2026-12-10T04:53:00Z'))).toBe('12월 10일 13:53')
  })
  it('rolls over the date and pads minutes', () => {
    expect(formatKstDateTime(Date.parse('2026-12-31T15:05:00Z'))).toBe('1월 1일 00:05')
  })
})

describe('formatValue', () => {
  const entry = (value: number | null, extra?: number) => ({ rank: 1, subject: 'x', value, extra })
  it('formats per award', () => {
    expect(formatValue('slowStarter', 'main', entry(80))).toBe('1분 20초')
    expect(formatValue('backAndForth', 'main', entry(31))).toBe('31번')
    expect(formatValue('owlLark', 'owl', entry(43.6))).toBe('44%')
    expect(formatValue('longShortText', 'longest', entry(2482))).toBe('2,482자')
    expect(formatValue('bragMaster', 'main', entry(310))).toBe('310자')
    expect(formatValue('questDifficulty', 'hardest', entry(5))).toBe('5명')
    expect(formatValue('lastFixer', 'main', entry(Date.parse('2026-12-10T04:53:00Z')))).toBe('12월 10일 13:53')
    expect(formatValue('quickClear', 'oneShot', entry(100))).toBe('1분 40초')
    expect(formatValue('quickClear', 'speedrun', entry(3600))).toBe('1시간')
    expect(formatValue('slowStarter', 'fast', entry(0))).toBe('0초')
    expect(formatValue('submitLast', 'main', entry(3600))).toBe('1시간')
  })
  it('returns an empty string for a missing value', () => {
    expect(formatValue('submitLast', 'main', entry(null))).toBe('')
  })
})

describe('formatDuration rounding', () => {
  it('rounds the smaller unit and carries over', () => {
    expect(formatDuration(86340 + 50)).toBe('1일')
    expect(formatDuration(3599)).toBe('59분 59초')
  })
})

describe('formatPeakHour', () => {
  it('names the part of the day and uses a 12-hour clock after noon', () => {
    expect(formatPeakHour(0)).toBe('새벽 0시대')
    expect(formatPeakHour(2)).toBe('새벽 2시대')
    expect(formatPeakHour(5)).toBe('새벽 5시대')
    expect(formatPeakHour(6)).toBe('오전 6시대')
    expect(formatPeakHour(11)).toBe('오전 11시대')
    expect(formatPeakHour(12)).toBe('오후 12시대')
    expect(formatPeakHour(13)).toBe('오후 1시대')
    expect(formatPeakHour(17)).toBe('오후 5시대')
    expect(formatPeakHour(18)).toBe('저녁 6시대')
    expect(formatPeakHour(21)).toBe('저녁 9시대')
    expect(formatPeakHour(22)).toBe('밤 10시대')
    expect(formatPeakHour(23)).toBe('밤 11시대')
  })
})

describe('podiumOrder', () => {
  it('puts 1st in the middle, 2nd on the left and 3rd on the right', () => {
    expect(podiumOrder(['1st', '2nd', '3rd'])).toEqual(['2nd', '1st', '3rd'])
  })
  it('shows only the entries there are, winner first from the centre', () => {
    expect(podiumOrder([])).toEqual([])
    expect(podiumOrder(['1st'])).toEqual(['1st'])
    expect(podiumOrder(['1st', '2nd'])).toEqual(['2nd', '1st'])
  })
  it('sends lower ranks outwards when there are more than three', () => {
    expect(podiumOrder(['a', 'b', 'c', 'd', 'e'])).toEqual(['d', 'b', 'a', 'c', 'e'])
  })
})
