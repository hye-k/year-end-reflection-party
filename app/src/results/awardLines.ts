import { SHARE_TIME_MS, type AwardScreen, type RankedEntry } from '../core/awards'
import { formatDuration, formatPeakHour, formatValue } from '../core/awardFormat'
import { findQuest } from '../core/content'

// Text lines shared by the laptop show and the phone view.
const DAY_MS = 86400 * 1000

export function subjectLabel(screenId: AwardScreen['id'], subject: string): string {
  return screenId === 'questDifficulty' ? findQuest(subject)?.prompt ?? subject : subject
}

export function extraText(screenId: AwardScreen['id'], panelKey: string, entry: RankedEntry): string | null {
  if (entry.extra === undefined) return null
  if (screenId === 'lastFixer') return `${entry.extra}번 제출`
  if (screenId === 'owlLark') return `가장 활발했던 시간: ${formatPeakHour(entry.extra)}`
  if (screenId === 'questDifficulty' && panelKey === 'easiest') return `답하는 데 보통 ${formatDuration(entry.extra)}`
  return null
}

export function valueText(screen: AwardScreen, panelKey: string, entry: RankedEntry, now: Date): string {
  if (entry.value === null) {
    const days = Math.max(0, Math.floor((now.getTime() - SHARE_TIME_MS) / DAY_MS))
    return `공유 후 ${days}일째 제출 중`
  }
  return formatValue(screen.id, panelKey, entry)
}
