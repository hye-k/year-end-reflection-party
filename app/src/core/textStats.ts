import { REFLECTION_QUESTS } from './content'
import type { Answer, ReflectionState } from './reflection'
import { graphemeLength } from './text'

export interface TextStats {
  totalChars: number
  bragChars: number
  answeredCount: number
}

const BRAG_ID = 'brag'

// True when the raw answer has at least one non-blank text or slot.
export function hasText(answer: unknown): boolean {
  if (typeof answer === 'string') return answer.trim() !== ''
  if (Array.isArray(answer)) return answer.some((slot) => typeof slot === 'string' && slot.trim() !== '')
  return false
}

function charsOf(answer: Answer | undefined): number {
  if (answer === undefined) return 0
  const parts = typeof answer === 'string' ? [answer] : answer
  return parts.reduce((sum, part) => sum + graphemeLength(part.trim()), 0)
}

export function textStatsOf(state: ReflectionState): TextStats {
  const stats: TextStats = { totalChars: 0, bragChars: 0, answeredCount: 0 }
  for (const quest of REFLECTION_QUESTS) {
    const chars = charsOf(state.answers[quest.id])
    stats.totalChars += chars
    if (quest.id === BRAG_ID) stats.bragChars = chars
    if (chars > 0) stats.answeredCount += 1
  }
  return stats
}
