import { useMemo, useState } from 'react'
import { computeAwards } from '../core/awards'
import { REFLECTION_QUESTS } from '../core/content'
import type { ResultsData } from '../core/resultsData'
import { buildSteps } from '../core/showSteps'

// What the laptop show and the phone view share: when the data was read, the award screens, and the page order.
export function useShowModel(data: ResultsData) {
  const mandalaCount = Object.keys(data.mandalas).length
  const [now] = useState(() => new Date())
  const awards = useMemo(() => computeAwards(data, now), [data, now])
  const steps = useMemo(
    () => buildSteps({ quests: REFLECTION_QUESTS.length, awards: awards.length, mandalas: mandalaCount }),
    [awards.length, mandalaCount],
  )
  return { now, awards, steps, mandalaCount }
}
