import { describe, expect, it } from 'vitest'
import {
  awardScreenOrder,
  computeAwards,
  MIN_EVENTS_FOR_TIME_OF_DAY,
  SHARE_TIME_MS,
  type AwardScreen,
  type AwardScreenId,
} from './awards'
import { REFLECTION_QUESTS } from './content'
import type { EventKind, TrackEvent } from './events'
import { emptyReflection, setAnswer, type ReflectionState } from './reflection'
import type { ResultsData } from './resultsData'

const NOW = new Date('2026-12-10T00:00:00.000Z')
const T0 = Date.parse('2026-11-14T03:00:00.000Z')
const at = (seconds: number) => new Date(T0 + seconds * 1000).toISOString()

function data(overrides: Partial<ResultsData> = {}): ResultsData {
  return {
    names: ['가', '나', '다', '라', '마'],
    reflections: {},
    mandalas: {},
    snapshot: {},
    submissions: { reflection: {}, mandala: {} },
    events: [],
    warnings: [],
    ...overrides,
  }
}

function ev(
  name: string,
  event: EventKind,
  ts: string,
  extra: Partial<TrackEvent> = {},
): TrackEvent {
  return { ts, name, form: 'reflection', event, quest: '', answered: 0, chars: 0, ...extra }
}

function screen(screens: AwardScreen[], id: AwardScreenId): AwardScreen {
  const found = screens.find((s) => s.id === id)
  if (!found) throw new Error(`screen ${id} missing`)
  return found
}

function panel(d: ResultsData, id: AwardScreenId, key = 'main') {
  const found = computeAwards(d, NOW).find((s) => s.id === id)
  if (!found) return []
  const entries = found.panels.find((p) => p.key === key)
  if (!entries) throw new Error(`panel ${key} missing`)
  return entries.entries
}

const summary = (entries: { rank: number; subject: string; value: number | null }[]) =>
  entries.map((e) => [e.rank, e.subject, e.value])

function written(texts: Record<string, string | string[]>): ReflectionState {
  return Object.entries(texts).reduce((state, [id, text]) => setAnswer(state, id, text), emptyReflection())
}

function fullyAnswered(extraBrag = ''): ReflectionState {
  let state = emptyReflection()
  for (const quest of REFLECTION_QUESTS) {
    const raw = quest.input.kind === 'slots' ? Array.from({ length: quest.input.slotCount }, (_, i) => (quest.id === 'brag' && i === 0 ? `x${extraBrag}` : 'x')) : 'x'
    state = setAnswer(state, quest.id, raw)
  }
  return state
}

describe('ranking rule', () => {
  it('ties share a rank and the next rank is skipped', () => {
    const events = [
      ...Array.from({ length: 3 }, (_, i) => ev('가', 'quest_enter', at(i))),
      ...Array.from({ length: 3 }, (_, i) => ev('나', 'quest_enter', at(i))),
      ev('다', 'quest_enter', at(0)),
    ]
    expect(summary(panel(data({ events }), 'backAndForth'))).toEqual([
      [1, '가', 3],
      [1, '나', 3],
      [3, '다', 1],
    ])
  })

  it('keeps every tied rank-1 entry on a top3 panel', () => {
    const events = ['가', '나', '다', '라'].map((name) => ev(name, 'quest_enter', at(0)))
    expect(panel(data({ events }), 'backAndForth').map((e) => e.rank)).toEqual([1, 1, 1, 1])
  })

  it('drops entries ranked below 3', () => {
    const events = [
      ev('가', 'quest_enter', at(0)), ev('가', 'quest_enter', at(1)), ev('가', 'quest_enter', at(2)), ev('가', 'quest_enter', at(3)),
      ev('나', 'quest_enter', at(0)), ev('나', 'quest_enter', at(1)), ev('나', 'quest_enter', at(2)),
      ev('다', 'quest_enter', at(0)), ev('다', 'quest_enter', at(1)),
      ev('라', 'quest_enter', at(0)),
    ]
    expect(panel(data({ events }), 'backAndForth').map((e) => e.subject)).toEqual(['가', '나', '다'])
  })

  it('ignores events of names outside the list', () => {
    const events = [ev('외부', 'quest_enter', at(0)), ev('가', 'quest_enter', at(0))]
    expect(panel(data({ events }), 'backAndForth').map((e) => e.subject)).toEqual(['가'])
  })
})

describe('slowStarter', () => {
  it('measures from snapshot.savedAt to the first event with chars > 0', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(0), answeredCount: 0, skipped: [] } },
      events: [ev('가', 'open', at(500)), ev('가', 'save', at(1000), { chars: 5 })],
    })
    expect(summary(panel(d, 'slowStarter', 'slow'))).toEqual([[1, '가', 1000]])
  })

  it('uses the earlier of savedAt and the first event as the start', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(300), answeredCount: 0, skipped: [] } },
      events: [ev('가', 'open', at(100)), ev('가', 'save', at(1000), { chars: 5 })],
    })
    expect(summary(panel(d, 'slowStarter', 'slow'))).toEqual([[1, '가', 900]])
  })

  it('measures to now when the person has not written', () => {
    const d = data({ snapshot: { 가: { savedAt: at(0), answeredCount: 0, skipped: [] } } })
    expect(panel(d, 'slowStarter', 'slow')[0].value).toBe((NOW.getTime() - T0) / 1000)
  })

  it('excludes someone who had written in the snapshot', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(0), answeredCount: 2, skipped: [] } },
      events: [ev('가', 'save', at(1000), { chars: 9 })],
    })
    expect(panel(d, 'slowStarter', 'slow')).toEqual([])
  })

  it('handles a person without snapshot whose first open has chars 0', () => {
    const d = data({
      events: [ev('가', 'open', at(0)), ev('가', 'quest_enter', at(10)), ev('가', 'save', at(600), { chars: 3 })],
    })
    expect(summary(panel(d, 'slowStarter', 'slow'))).toEqual([[1, '가', 600]])
  })

  it('excludes a no-snapshot person whose first open already has chars', () => {
    const d = data({ events: [ev('가', 'open', at(0), { chars: 4 }), ev('가', 'save', at(600), { chars: 8 })] })
    expect(panel(d, 'slowStarter', 'slow')).toEqual([])
  })

  it('excludes a no-snapshot person without an open event, and people with no records', () => {
    const d = data({ events: [ev('가', 'save', at(600), { chars: 8 })] })
    expect(panel(d, 'slowStarter', 'slow')).toEqual([])
  })

  it('excludes a snapshot person whose first writing event is a restored-draft open', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(0), answeredCount: 0, skipped: [] } },
      events: [ev('가', 'open', at(500), { chars: 7 }), ev('가', 'save', at(900), { chars: 9 })],
    })
    expect(panel(d, 'slowStarter', 'slow')).toEqual([])
  })

  it('measures to now only without a submission and without draft text', () => {
    const snapshot = { savedAt: at(0), answeredCount: 0, skipped: [] }
    const submitted = data({
      snapshot: { 가: snapshot },
      submissions: { reflection: { 가: [at(10)] }, mandala: {} },
    })
    expect(panel(submitted, 'slowStarter', 'slow')).toEqual([])
    const hasDraftText = data({ snapshot: { 가: snapshot }, reflections: { 가: written({ thanks: 'abc' }) } })
    expect(panel(hasDraftText, 'slowStarter', 'slow')).toEqual([])
    const blankDraft = data({ snapshot: { 가: snapshot }, reflections: { 가: written({ thanks: '  ' }) } })
    expect(panel(blankDraft, 'slowStarter', 'slow')[0].value).toBe((NOW.getTime() - T0) / 1000)
  })

  it('keeps only rank 1: the larger gap', () => {
    const d = data({
      snapshot: {
        가: { savedAt: at(0), answeredCount: 0, skipped: [] },
        나: { savedAt: at(0), answeredCount: 0, skipped: [] },
      },
      events: [ev('가', 'save', at(100), { chars: 1 }), ev('나', 'save', at(900), { chars: 1 })],
    })
    expect(summary(panel(d, 'slowStarter', 'slow'))).toEqual([[1, '나', 900]])
  })
})

describe('slowStarter screen', () => {
  const share = (seconds: number) => new Date(SHARE_TIME_MS + seconds * 1000).toISOString()
  const fast = (d: ResultsData) => panel(d, 'slowStarter', 'fast')

  it('has the panels slow then fast', () => {
    const d = data({ names: ['가'], submissions: { reflection: { 가: [share(5)] }, mandala: {} } })
    expect(screen(computeAwards(d, NOW), 'slowStarter').panels.map((p) => p.key)).toEqual(['slow', 'fast'])
  })

  it('fast: the smallest time from the share to the first submission wins; pending people are not candidates', () => {
    const d = data({
      names: ['가', '나', '다'],
      submissions: { reflection: { 가: [share(500)], 나: [share(60), share(9000)] }, mandala: {} },
    })
    expect(summary(fast(d))).toEqual([[1, '나', 60]])
  })

  it('fast: uses the earliest submission of each person whatever the list order', () => {
    const d = data({
      names: ['가', '나'],
      submissions: { reflection: { 가: [share(900), share(10)], 나: [share(100)] }, mandala: {} },
    })
    expect(summary(fast(d))).toEqual([[1, '가', 10]])
  })

  it('fast: ties share rank 1', () => {
    const d = data({
      names: ['가', '나', '다'],
      submissions: { reflection: { 가: [share(30)], 나: [share(30)], 다: [share(90)] }, mandala: {} },
    })
    expect(summary(fast(d))).toEqual([[1, '가', 30], [1, '나', 30]])
  })

  it('fast: a submission before the share time is clamped to 0 and ties with other zeros', () => {
    const d = data({
      names: ['가', '나', '다'],
      submissions: { reflection: { 가: [share(-500)], 나: [share(-1)], 다: [share(5)] }, mandala: {} },
    })
    expect(summary(fast(d))).toEqual([[1, '가', 0], [1, '나', 0]])
  })

  it('fast is empty when nobody submitted, and the screen is then omitted without a slow entry', () => {
    const d = data({ names: ['가', '나'] })
    expect(fast(d)).toEqual([])
  })

  it('keeps the screen when only the fast panel has entries', () => {
    const d = data({ names: ['가'], submissions: { reflection: { 가: [share(5)] }, mandala: {} } })
    const s = screen(computeAwards(d, NOW), 'slowStarter')
    expect(s.panels.map((p) => p.entries.length)).toEqual([0, 1])
  })
})

describe('backAndForth', () => {
  it('counts every quest_enter, including re-entering the same question', () => {
    const events = [
      ev('가', 'quest_enter', at(0), { quest: 'thanks' }),
      ev('가', 'quest_enter', at(1), { quest: 'let-go' }),
      ev('가', 'quest_enter', at(2), { quest: 'thanks' }),
      ev('나', 'quest_enter', at(0), { quest: 'thanks' }),
    ]
    expect(summary(panel(data({ events }), 'backAndForth'))).toEqual([[1, '가', 3], [2, '나', 1]])
  })

  it('ignores mandala events and people without quest_enter', () => {
    const events = [
      ev('가', 'quest_enter', at(0), { form: 'mandala' }),
      ev('나', 'open', at(0)),
    ]
    expect(panel(data({ events }), 'backAndForth')).toEqual([])
  })
})

describe('owlLark', () => {
  const enough = (name: string, hoursUtc: number[], total = MIN_EVENTS_FOR_TIME_OF_DAY) => {
    const events: TrackEvent[] = []
    for (let i = 0; i < total; i++) {
      const hour = hoursUtc[i % hoursUtc.length]
      events.push(ev(name, 'save', `2026-11-1${(i % 5) + 4}T${String(hour).padStart(2, '0')}:00:00.000Z`))
    }
    return events
  }

  it('uses KST: 15:00Z is KST hour 0 and counts as owl', () => {
    const d = data({ events: enough('가', [15]) })
    expect(summary(panel(d, 'owlLark', 'owl'))).toEqual([[1, '가', 100]])
    expect(panel(d, 'owlLark', 'lark')).toEqual([])
  })

  it('counts KST 06:00 to 11:59 as lark (21:00Z is KST 6)', () => {
    const d = data({ events: enough('가', [21, 10]) })
    expect(summary(panel(d, 'owlLark', 'lark'))).toEqual([[1, '가', 50]])
    expect(panel(d, 'owlLark', 'owl')).toEqual([])
  })

  it('needs the minimum number of events', () => {
    const d49 = data({ events: enough('가', [15], MIN_EVENTS_FOR_TIME_OF_DAY - 1) })
    expect(computeAwards(d49, NOW).map((s) => s.id)).not.toContain('owlLark')
    const d50 = data({ events: enough('가', [15], MIN_EVENTS_FOR_TIME_OF_DAY) })
    expect(computeAwards(d50, NOW).map((s) => s.id)).toContain('owlLark')
  })

  it('adds the KST peak hour as extra, ties going to the earlier hour', () => {
    const d = data({ events: [...enough('가', [15, 15, 16]), ...enough('나', [21, 22])] })
    // 가: KST hours 0 (2/3) and 1 (1/3) -> peak 0. 나: KST 6 and 7 equally -> earlier hour 6.
    expect(panel(d, 'owlLark', 'owl')[0].extra).toBe(0)
    expect(panel(d, 'owlLark', 'lark')[0].extra).toBe(6)
  })

  it('the peak hour counts all of the person events, not only those in the owl range', () => {
    const d = data({ events: enough('가', [15, 3, 3]) })
    // KST 0 once per three, KST 12 twice per three -> peak 12 although the owl share is the award basis.
    expect(panel(d, 'owlLark', 'owl')[0].extra).toBe(12)
  })

  it('drops people whose share is 0 and keeps only the top entry', () => {
    const d = data({ events: [...enough('가', [15, 3]), ...enough('나', [15, 15, 3]), ...enough('다', [22])] })
    const owl = panel(d, 'owlLark', 'owl')
    expect(owl.map((e) => [e.rank, e.subject])).toEqual([[1, '나']])
    expect(owl[0].value).toBeCloseTo(68, 5)
    expect(summary(panel(d, 'owlLark', 'lark'))).toEqual([[1, '다', 100]])
  })
})

describe('quickClear: oneShot panel', () => {
  const oneShotPanel = (d: ResultsData) => panel(d, 'quickClear', 'oneShot')
  const clean = (name: string, seconds: number) => [
    ev(name, 'open', at(0)),
    ev(name, 'save', at(10), { chars: 5 }),
    ev(name, 'submit', at(seconds), { chars: 9 }),
  ]

  it('keeps only rank 1: the shorter time wins, with the open count', () => {
    const d = data({ events: [...clean('가', 300), ...clean('나', 100)] })
    expect(oneShotPanel(d).map((e) => [e.rank, e.subject, e.value, e.extra])).toEqual([[1, '나', 100, 1]])
  })

  it('keeps every entry tied at rank 1', () => {
    const d = data({ events: [...clean('가', 100), ...clean('나', 100), ...clean('다', 300)] })
    expect(summary(oneShotPanel(d))).toEqual([[1, '가', 100], [1, '나', 100]])
  })

  it('excludes someone whose draft already had answers in the snapshot', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(0), answeredCount: 2, skipped: [] } },
      events: clean('가', 100),
    })
    expect(oneShotPanel(d)).toEqual([])
  })

  it('excludes someone whose single open already had chars', () => {
    const d = data({
      events: [ev('가', 'open', at(0), { chars: 4 }), ev('가', 'save', at(10), { chars: 9 }), ev('가', 'submit', at(100))],
    })
    expect(oneShotPanel(d)).toEqual([])
  })

  it('keeps someone whose snapshot has no answers', () => {
    const d = data({
      snapshot: { 가: { savedAt: at(0), answeredCount: 0, skipped: [] } },
      events: clean('가', 100),
    })
    expect(oneShotPanel(d).map((e) => e.subject)).toEqual(['가'])
  })

  it('excludes two opens, no submit, and two submits', () => {
    const d = data({
      events: [
        ev('가', 'open', at(0)), ev('가', 'open', at(5)), ev('가', 'submit', at(50)),
        ev('나', 'open', at(0)), ev('나', 'save', at(5)),
        ev('다', 'open', at(0)), ev('다', 'submit', at(5)), ev('다', 'submit', at(9)),
      ],
    })
    expect(oneShotPanel(d)).toEqual([])
  })

  it('excludes a decrease of chars between saves', () => {
    const d = data({
      events: [
        ev('가', 'open', at(0)),
        ev('가', 'save', at(10), { chars: 20 }),
        ev('가', 'save', at(20), { chars: 5 }),
        ev('가', 'submit', at(30)),
      ],
    })
    expect(oneShotPanel(d)).toEqual([])
  })

  it('sorts saves by time even when the input is out of order', () => {
    const d = data({
      events: [
        ev('가', 'open', at(0)),
        ev('가', 'save', at(20), { chars: 20 }),
        ev('가', 'save', at(10), { chars: 5 }),
        ev('가', 'submit', at(30)),
      ],
    })
    expect(summary(oneShotPanel(d))).toEqual([[1, '가', 30]])
  })

  it('ignores mandala events', () => {
    const d = data({
      events: [
        ...clean('가', 60),
        ev('가', 'open', at(100), { form: 'mandala' }),
        ev('가', 'submit', at(200), { form: 'mandala' }),
      ],
    })
    expect(summary(oneShotPanel(d))).toEqual([[1, '가', 60]])
  })
})

describe('quickClear screen', () => {
  it('has the panels oneShot then speedrun, and stays when only one has entries', () => {
    const d = data({
      events: [ev('가', 'open', at(0)), ev('가', 'submit', at(60), { chars: 3 })],
    })
    const s = screen(computeAwards(d, NOW), 'quickClear')
    expect(s.panels.map((p) => [p.key, p.entries.length])).toEqual([['oneShot', 1], ['speedrun', 0]])
  })
})

describe('quickClear: speedrun panel', () => {
  const both = (reflectionFirst: number, mandalaFirst: number) => ({
    reflection: { 가: [at(reflectionFirst)] },
    mandala: { 가: [at(mandalaFirst)] },
  })

  it('spans the earlier first event to the later first submission', () => {
    const d = data({
      events: [
        ev('가', 'open', at(100)),
        ev('가', 'open', at(50), { form: 'mandala' }),
      ],
      submissions: both(400, 700),
    })
    expect(summary(panel(d, 'quickClear', 'speedrun'))).toEqual([[1, '가', 650]])
  })

  it('keeps only the shorter run (rank 1)', () => {
    const d = data({
      events: [
        ev('가', 'open', at(0)), ev('가', 'open', at(0), { form: 'mandala' }),
        ev('나', 'open', at(0)), ev('나', 'open', at(0), { form: 'mandala' }),
      ],
      submissions: {
        reflection: { 가: [at(500)], 나: [at(100)] },
        mandala: { 가: [at(600)], 나: [at(200)] },
      },
    })
    expect(summary(panel(d, 'quickClear', 'speedrun'))).toEqual([[1, '나', 200]])
  })

  it('excludes people who submitted only one form', () => {
    const d = data({
      events: [ev('가', 'open', at(0)), ev('가', 'open', at(0), { form: 'mandala' })],
      submissions: { reflection: { 가: [at(100)] }, mandala: {} },
    })
    expect(panel(d, 'quickClear', 'speedrun')).toEqual([])
  })

  it('excludes people lacking events in both forms', () => {
    const d = data({ events: [ev('가', 'open', at(0))], submissions: both(100, 200) })
    expect(panel(d, 'quickClear', 'speedrun')).toEqual([])
  })

  it('excludes a first submission earlier than the form first event', () => {
    const d = data({
      events: [ev('가', 'open', at(300)), ev('가', 'open', at(0), { form: 'mandala' })],
      submissions: both(100, 400),
    })
    expect(panel(d, 'quickClear', 'speedrun')).toEqual([])
  })
})

describe('questDifficulty', () => {
  const ids = REFLECTION_QUESTS.map((q) => q.id)
  const last = ids[ids.length - 1]

  it('hardest counts distinct skippers across events and snapshot, ignoring unknown names', () => {
    const d = data({
      events: [
        ev('가', 'skip', at(0), { quest: 'thanks' }),
        ev('가', 'skip', at(5), { quest: 'thanks' }),
        ev('나', 'skip', at(0), { quest: 'thanks' }),
        ev('외부', 'skip', at(0), { quest: 'thanks' }),
        ev('나', 'skip', at(9), { quest: 'let-go' }),
      ],
      snapshot: {
        나: { savedAt: at(0), answeredCount: 1, skipped: ['thanks'] },
        다: { savedAt: at(0), answeredCount: 1, skipped: ['thanks', 'let-go'] },
        외부: { savedAt: at(0), answeredCount: 1, skipped: ['thanks'] },
      },
    })
    expect(summary(panel(d, 'questDifficulty', 'hardest'))).toEqual([[1, 'thanks', 3]])
  })

  it('hardest keeps all tied questions', () => {
    const d = data({
      events: [ev('가', 'skip', at(0), { quest: 'thanks' }), ev('가', 'skip', at(1), { quest: 'let-go' })],
    })
    expect(summary(panel(d, 'questDifficulty', 'hardest'))).toEqual([[1, 'thanks', 1], [1, 'let-go', 1]])
  })

  it('easiest: a zero-skipper question wins and ties break by shorter median dwell', () => {
    const skipAll = ids.filter((id) => id !== 'thanks' && id !== 'let-go').map((id) => ev('가', 'skip', at(0), { quest: id }))
    const d = data({
      events: [
        ...skipAll,
        ev('가', 'quest_enter', at(0), { quest: 'thanks' }),
        ev('가', 'quest_enter', at(100), { quest: 'let-go' }),
        ev('가', 'quest_enter', at(130), { quest: 'warmup-food' }),
        ev('가', 'save', at(160), { quest: 'warmup-food' }),
        ev('가', 'submit', at(200)),
      ],
    })
    const entries = panel(d, 'questDifficulty', 'easiest')
    expect(entries.map((e) => [e.rank, e.subject, e.value, e.extra])).toEqual([[1, 'let-go', 0, 30]])
  })

  it('easiest: a question without dwell data loses ties and has no extra', () => {
    const skipAll = ids.filter((id) => id !== 'thanks' && id !== 'let-go').map((id) => ev('가', 'skip', at(0), { quest: id }))
    const d = data({
      events: [...skipAll, ev('가', 'quest_enter', at(0), { quest: 'thanks' }), ev('가', 'submit', at(50))],
    })
    expect(panel(d, 'questDifficulty', 'easiest').map((e) => [e.subject, e.extra])).toEqual([['thanks', 50]])
  })

  it('easiest: fully equal pairs share rank 1', () => {
    const skipAll = ids.filter((id) => id !== 'thanks' && id !== 'let-go').map((id) => ev('가', 'skip', at(0), { quest: id }))
    const d = data({
      events: [
        ...skipAll,
        ev('가', 'quest_enter', at(0), { quest: 'thanks' }),
        ev('가', 'quest_enter', at(20), { quest: 'let-go' }),
        ev('가', 'submit', at(40)),
      ],
    })
    expect(summary(panel(d, 'questDifficulty', 'easiest'))).toEqual([[1, 'thanks', 0], [1, 'let-go', 0]])
  })

  it('easiest is empty when no question has dwell data', () => {
    const d = data({ events: [ev('가', 'skip', at(0), { quest: 'thanks' })] })
    expect(panel(d, 'questDifficulty', 'easiest')).toEqual([])
    expect(panel(d, 'questDifficulty', 'hardest').map((e) => e.subject)).toEqual(['thanks'])
  })

  it('hardest entries carry no extra even when the question has dwell data', () => {
    const d = data({
      events: [
        ev('가', 'quest_enter', at(0), { quest: 'thanks' }),
        ev('가', 'skip', at(10), { quest: 'thanks' }),
        ev('가', 'submit', at(30)),
      ],
    })
    const [entry] = panel(d, 'questDifficulty', 'hardest')
    expect(entry.subject).toBe('thanks')
    expect('extra' in entry).toBe(false)
  })

  it('dwell discards stretches of 600 s or more and sums repeated visits', () => {
    const skipAll = ids.filter((id) => id !== 'thanks' && id !== 'let-go').map((id) => ev('가', 'skip', at(0), { quest: id }))
    const d = data({
      events: [
        ...skipAll,
        ev('가', 'quest_enter', at(0), { quest: 'thanks' }),
        ev('가', 'quest_enter', at(599), { quest: 'let-go' }),
        ev('가', 'quest_enter', at(1199), { quest: 'thanks' }),
        ev('가', 'quest_enter', at(1210), { quest: 'let-go' }),
        ev('가', 'quest_enter', at(2000), { quest: 'warmup-food' }),
      ],
    })
    const byId = Object.fromEntries(panel(d, 'questDifficulty', 'easiest').map((e) => [e.subject, e.extra]))
    expect(byId.thanks).toBe(599 + 11)
    expect(byId['let-go']).toBeUndefined()
  })

  it('the last question gets dwell from the submit event, or the last event as fallback', () => {
    const base = ids.filter((id) => id !== last).map((id) => ev('가', 'skip', at(0), { quest: id }))
    const withSubmit = data({
      events: [...base, ev('가', 'quest_enter', at(0), { quest: last }), ev('가', 'save', at(40), { quest: last }), ev('가', 'submit', at(90))],
    })
    expect(panel(withSubmit, 'questDifficulty', 'easiest')[0]).toMatchObject({ subject: last, value: 0, extra: 90 })
    const noSubmit = data({
      events: [...base, ev('가', 'quest_enter', at(0), { quest: last }), ev('가', 'save', at(40), { quest: last })],
    })
    expect(panel(noSubmit, 'questDifficulty', 'easiest')[0]).toMatchObject({ subject: last, extra: 40 })
  })

  it('dwell median is taken over people totals', () => {
    const skipAll = ids.filter((id) => id !== 'thanks').map((id) => ev('가', 'skip', at(0), { quest: id }))
    const visit = (name: string, secs: number) => [
      ev(name, 'quest_enter', at(0), { quest: 'thanks' }),
      ev(name, 'submit', at(secs)),
    ]
    const d = data({ events: [...skipAll, ...visit('나', 10), ...visit('다', 30), ...visit('라', 100)] })
    expect(panel(d, 'questDifficulty', 'easiest')[0]).toMatchObject({ subject: 'thanks', extra: 30 })
  })
})

describe('longShortText', () => {
  it('longest ranks by total chars and ignores people with nothing answered', () => {
    const d = data({
      reflections: {
        가: written({ thanks: 'abc' }),
        나: written({ thanks: 'abcdef' }),
        다: emptyReflection(),
      },
    })
    expect(summary(panel(d, 'longShortText', 'longest'))).toEqual([[1, '나', 6]])
  })

  it('shortest only considers people who answered all questions', () => {
    const d = data({
      reflections: {
        가: fullyAnswered('abcd'),
        나: fullyAnswered(),
        다: written({ thanks: 'a' }),
      },
    })
    const entries = panel(d, 'longShortText', 'shortest')
    expect(entries.map((e) => [e.rank, e.subject])).toEqual([[1, '나']])
  })

  it('shortest is an empty panel when nobody answered everything, and the screen stays', () => {
    const d = data({ reflections: { 가: written({ thanks: 'abc' }) } })
    const screens = computeAwards(d, NOW)
    expect(screen(screens, 'longShortText').panels.map((p) => [p.key, p.entries.length])).toEqual([
      ['longest', 1],
      ['shortest', 0],
    ])
  })
})

describe('bragMaster', () => {
  it('ranks by brag characters and drops zero', () => {
    const d = data({
      reflections: {
        가: written({ brag: ['a', 'b', 'c', '', ''] }),
        나: written({ brag: ['abc', 'de', '', '', ''] }),
        다: written({ thanks: 'only elsewhere' }),
      },
    })
    expect(summary(panel(d, 'bragMaster'))).toEqual([[1, '나', 5], [2, '가', 3]])
  })
})

describe('lastFixer', () => {
  it('needs 2+ submissions, ranks the latest last submission first, and reports the count', () => {
    const d = data({
      submissions: {
        reflection: {
          가: [at(0)],
          나: [at(0), at(500)],
          다: [at(0), at(100), at(900)],
        },
        mandala: {},
      },
    })
    expect(panel(d, 'lastFixer').map((e) => [e.rank, e.subject, e.value, e.extra])).toEqual([
      [1, '다', T0 + 900_000, 3],
      [2, '나', T0 + 500_000, 2],
    ])
  })
})

describe('submitLast', () => {
  const share = (seconds: number) => new Date(SHARE_TIME_MS + seconds * 1000).toISOString()
  const last = (d: ResultsData) => panel(d, 'submitLast')

  it('SHARE_TIME_MS is 2026-11-13T10:57:00Z', () => {
    expect(SHARE_TIME_MS).toBe(Date.parse('2026-11-13T10:57:00Z'))
  })

  it('all pending people share rank 1 with null values and nobody else is shown', () => {
    const d = data({
      names: ['가', '나', '다', '라', '마'],
      submissions: {
        reflection: { 가: [share(100)], 나: [share(5000), share(9000)], 다: [share(60)] },
        mandala: {},
      },
    })
    expect(summary(last(d))).toEqual([[1, '라', null], [1, '마', null]])
  })

  it('with one pending person only that person is shown', () => {
    const d = data({
      names: ['가', '나', '다'],
      submissions: { reflection: { 가: [share(100)], 나: [share(300)] }, mandala: {} },
    })
    expect(summary(last(d))).toEqual([[1, '다', null]])
  })

  it('uses the first submission, ignoring later re-submissions', () => {
    const d = data({
      names: ['가', '나'],
      submissions: { reflection: { 가: [share(100), share(9999)], 나: [share(200)] }, mandala: {} },
    })
    expect(summary(last(d))).toEqual([[1, '나', 200]])
  })

  it('when everybody submitted, the latest first-submitter is rank 1, ties included', () => {
    const d = data({
      names: ['가', '나', '다'],
      submissions: { reflection: { 가: [share(10)], 나: [share(20)], 다: [share(20)] }, mandala: {} },
    })
    expect(summary(last(d))).toEqual([[1, '나', 20], [1, '다', 20]])
  })

  it('allows negative values for submissions before the share time', () => {
    const d = data({ names: ['가'], submissions: { reflection: { 가: [share(-30)] }, mandala: {} } })
    expect(summary(last(d))).toEqual([[1, '가', -30]])
  })
})

describe('computeAwards', () => {
  it('returns screens in awardScreenOrder order', () => {
    const d = data({
      events: [ev('가', 'quest_enter', at(0))],
      reflections: { 가: written({ thanks: 'abc', brag: ['xy', '', '', '', ''] }) },
      submissions: { reflection: { 가: [at(0), at(5)] }, mandala: {} },
    })
    const ids = computeAwards(d, NOW).map((s) => s.id)
    expect(ids).toEqual(awardScreenOrder.filter((id) => ids.includes(id)))
    expect(ids).toEqual(expect.arrayContaining(['backAndForth', 'longShortText', 'bragMaster', 'lastFixer', 'submitLast']))
  })

  it('has the documented order', () => {
    expect(awardScreenOrder).toEqual([
      'slowStarter', 'backAndForth', 'owlLark', 'quickClear',
      'questDifficulty', 'longShortText', 'bragMaster', 'lastFixer', 'submitLast',
    ])
  })

  it('omits a screen whose panels are all empty', () => {
    const ids = computeAwards(data({ names: [] }), NOW).map((s) => s.id)
    expect(ids).not.toContain('backAndForth')
    expect(ids).not.toContain('bragMaster')
  })

  it('drops questDifficulty when there are no skips and no dwell data', () => {
    const ids = computeAwards(data({ events: [ev('가', 'open', at(0))] }), NOW).map((s) => s.id)
    expect(ids).not.toContain('questDifficulty')
  })

  it('keeps a screen with one empty and one non-empty panel', () => {
    const d = data({ reflections: { 가: written({ thanks: 'abc' }) } })
    const s = screen(computeAwards(d, NOW), 'longShortText')
    expect(s.panels.map((p) => p.entries.length)).toEqual([1, 0])
  })
})
