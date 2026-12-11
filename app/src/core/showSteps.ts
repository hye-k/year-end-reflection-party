export type Step =
  | { kind: 'start' }
  | { kind: 'chapter'; index: number }
  | { kind: 'quest'; index: number }
  | { kind: 'award'; index: number }
  | { kind: 'mandala'; index: number }
  | { kind: 'end' }

export interface StepCounts {
  quests: number
  awards: number
  mandalas: number
}

// Chapter divider numbers, in show order: 0 = reflection questions, 1 = awards, 2 = mandalas.
export const CHAPTER_COUNT = 3

export function buildSteps(counts: StepCounts): Step[] {
  // A section with no pages gets no chapter divider either.
  const section = (chapter: number, kind: 'quest' | 'award' | 'mandala', count: number): Step[] =>
    count === 0 ? [] : [{ kind: 'chapter', index: chapter }, ...Array.from({ length: count }, (_, index): Step => ({ kind, index }))]
  return [
    { kind: 'start' },
    ...section(0, 'quest', counts.quests),
    ...section(1, 'award', counts.awards),
    ...section(2, 'mandala', counts.mandalas),
    { kind: 'end' },
  ]
}

export function stepKey(step: Step): string {
  return step.kind === 'start' || step.kind === 'end' ? step.kind : `${step.kind}:${step.index}`
}

export function findStep(steps: Step[], key: string | null): number {
  if (key === null) return 0
  return Math.max(0, steps.findIndex((step) => stepKey(step) === key))
}
