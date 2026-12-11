import type { AwardScreenId, RankedEntry } from './awards'

const KST_OFFSET_MS = 9 * 3600 * 1000
const UNITS = [
  { label: '일', seconds: 86400 },
  { label: '시간', seconds: 3600 },
  { label: '분', seconds: 60 },
  { label: '초', seconds: 1 },
] as const

// Two largest units from the first non-zero one; the smaller unit is rounded (2303555 s is "26일 16시간").
// A zero second unit is dropped ("1시간", not "1시간 0분").
export function formatDuration(totalSeconds: number): string {
  const whole = Math.max(0, Math.floor(totalSeconds))
  const firstOf = (value: number) => UNITS.findIndex((unit) => value >= unit.seconds)
  if (firstOf(whole) === -1) return '0초'
  const granularity = UNITS[firstOf(whole) + 1]?.seconds ?? 1
  let rest = Math.round(whole / granularity) * granularity
  const first = firstOf(rest)
  const parts: string[] = []
  for (const unit of UNITS.slice(first, first + 2)) {
    const amount = Math.floor(rest / unit.seconds)
    rest -= amount * unit.seconds
    if (amount > 0) parts.push(`${amount}${unit.label}`)
  }
  return parts.join(' ')
}

// Epoch milliseconds shown as Korean standard time (UTC+9, no daylight saving), e.g. "12월 10일 13:53".
export function formatKstDateTime(epochMs: number): string {
  const kst = new Date(epochMs + KST_OFFSET_MS)
  const minutes = String(kst.getUTCMinutes()).padStart(2, '0')
  const hours = String(kst.getUTCHours()).padStart(2, '0')
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${hours}:${minutes}`
}

// A KST hour 0-23 as a part of the day and a clock hour, e.g. 2 -> "새벽 2시대", 13 -> "오후 1시대".
// Parts of the day: 새벽 0-5, 오전 6-11, 오후 12-17, 저녁 18-21, 밤 22-23; after noon the clock is 12-hour.
export function formatPeakHour(hour: number): string {
  const part = hour < 6 ? '새벽' : hour < 12 ? '오전' : hour < 18 ? '오후' : hour < 22 ? '저녁' : '밤'
  const clock = hour > 12 ? hour - 12 : hour
  return `${part} ${clock}시대`
}

// Text for the value of one ranked row. A null value (pending submission) gives an empty string; the screen words it.
export function formatValue(id: AwardScreenId, _panelKey: string, entry: RankedEntry): string {
  const value = entry.value
  if (value === null) return ''
  switch (id) {
    case 'slowStarter':
    case 'quickClear':
    case 'submitLast':
      return formatDuration(value)
    case 'backAndForth':
      return `${value}번`
    case 'owlLark':
      return `${Math.round(value)}%`
    case 'questDifficulty':
      return `${value}명`
    case 'longShortText':
    case 'bragMaster':
      return `${value.toLocaleString('en-US')}자`
    case 'lastFixer':
      return formatKstDateTime(value)
  }
}

// Podium placement for items already sorted from the best rank: the winner in the middle, then alternately to
// the left and the right, so 2nd ends up on the left and 3rd on the right. Tied items fall on either side.
export function podiumOrder<T>(sortedByRank: readonly T[]): T[] {
  const placed: T[] = []
  sortedByRank.forEach((item, index) => {
    if (index === 0 || index % 2 === 0) placed.push(item)
    else placed.unshift(item)
  })
  return placed
}
