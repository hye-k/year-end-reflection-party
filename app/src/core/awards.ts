import { REFLECTION_QUESTS } from './content'
import type { TrackEvent } from './events'
import type { ResultsData } from './resultsData'
import { textStatsOf } from './textStats'

export type AwardScreenId =
  | 'slowStarter'
  | 'backAndForth'
  | 'owlLark'
  | 'quickClear'
  | 'questDifficulty'
  | 'longShortText'
  | 'bragMaster'
  | 'lastFixer'
  | 'submitLast'

// value and extra are seconds (durations), counts, percent 0-100 (owlLark value),
// a KST hour 0-23 (owlLark extra), or epoch milliseconds (lastFixer value);
// value is null for a pending person on submitLast.
export interface RankedEntry {
  rank: number
  subject: string
  value: number | null
  extra?: number
}

export interface AwardPanel {
  key: string
  entries: RankedEntry[]
}

export interface AwardScreen {
  id: AwardScreenId
  panels: AwardPanel[]
}

export const awardScreenOrder: readonly AwardScreenId[] = [
  'slowStarter',
  'backAndForth',
  'owlLark',
  'quickClear',
  'questDifficulty',
  'longShortText',
  'bragMaster',
  'lastFixer',
  'submitLast',
]

export const SHARE_TIME_MS = Date.parse('2026-11-13T10:57:00Z')
export const MIN_EVENTS_FOR_TIME_OF_DAY = 50

const KST_OFFSET_MS = 9 * 3600 * 1000
const LONGEST_DWELL_S = 600
const TOP_N = 3

interface Candidate {
  subject: string
  value: number | null
  extra?: number
}

// Positive when `a` is worse than `b`; ties are resolved by position in `order`.
type Compare = (a: Candidate, b: Candidate) => number

const higher: Compare = (a, b) => (b.value ?? 0) - (a.value ?? 0)
const lower: Compare = (a, b) => (a.value ?? 0) - (b.value ?? 0)

function rankCandidates(candidates: Candidate[], compare: Compare, order: readonly string[]): RankedEntry[] {
  const position = (subject: string) => order.indexOf(subject)
  const sorted = [...candidates].sort((a, b) => compare(a, b) || position(a.subject) - position(b.subject))
  const entries: RankedEntry[] = []
  sorted.forEach((candidate, index) => {
    const previous = sorted[index - 1]
    const rank = previous && compare(previous, candidate) === 0 ? entries[index - 1].rank : index + 1
    entries.push({ rank, ...candidate })
  })
  return entries
}

const top = (entries: RankedEntry[], maxRank: number) => entries.filter((entry) => entry.rank <= maxRank)

const seconds = (fromMs: number, toMs: number) => (toMs - fromMs) / 1000
const time = (ts: string) => Date.parse(ts)

interface Context {
  data: ResultsData
  now: Date
  // Reflection and mandala events per known name, ascending by time.
  reflectionEvents: Map<string, TrackEvent[]>
  mandalaEvents: Map<string, TrackEvent[]>
}

function groupEvents(events: TrackEvent[], names: Set<string>, form: TrackEvent['form']) {
  const grouped = new Map<string, TrackEvent[]>()
  for (const event of events) {
    if (event.form !== form || !names.has(event.name)) continue
    const list = grouped.get(event.name)
    if (list) list.push(event)
    else grouped.set(event.name, [event])
  }
  for (const list of grouped.values()) list.sort((a, b) => time(a.ts) - time(b.ts))
  return grouped
}

function slowStarter({ data, now, reflectionEvents }: Context): AwardPanel[] {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const events = reflectionEvents.get(name) ?? []
    const snap = data.snapshot[name]
    const firstWriting = events.find((event) => event.chars > 0)
    // An open that already has chars is a restored draft: the writing happened in an unlogged window.
    if (firstWriting?.event === 'open') continue
    if (!firstWriting && !neverWrote(data, name)) continue
    const writingMs = firstWriting ? time(firstWriting.ts) : now.getTime()
    let startMs: number
    if (snap) {
      if (snap.answeredCount > 0) continue
      startMs = Math.min(time(snap.savedAt), events.length > 0 ? time(events[0].ts) : Infinity)
    } else {
      const firstOpen = events.find((event) => event.event === 'open')
      if (!firstOpen || firstOpen.chars > 0) continue
      startMs = time(firstOpen.ts)
    }
    const gap = seconds(startMs, writingMs)
    if (gap >= 0) candidates.push({ subject: name, value: gap })
  }
  return [{ key: 'slow', entries: top(rankCandidates(candidates, higher, data.names), 1) }, submitFirst(data)]
}

// Measuring to `now` is fair only for someone with no submission and no text in the current draft.
function neverWrote(data: ResultsData, name: string): boolean {
  if ((data.submissions.reflection[name] ?? []).length > 0) return false
  const state = data.reflections[name]
  return !state || textStatsOf(state).answeredCount === 0
}

function backAndForth({ data, reflectionEvents }: Context): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const count = (reflectionEvents.get(name) ?? []).filter((event) => event.event === 'quest_enter').length
    if (count > 0) candidates.push({ subject: name, value: count })
  }
  return { key: 'main', entries: top(rankCandidates(candidates, higher, data.names), TOP_N) }
}

// The hour (0-23) with the most events; the earlier hour wins a tie.
function peakHour(hours: number[]): number {
  const counts = new Array<number>(24).fill(0)
  for (const hour of hours) counts[hour] += 1
  return counts.indexOf(Math.max(...counts))
}

function owlLark({ data, reflectionEvents }: Context): AwardPanel[] {
  const owls: Candidate[] = []
  const larks: Candidate[] = []
  for (const name of data.names) {
    const events = reflectionEvents.get(name) ?? []
    if (events.length < MIN_EVENTS_FOR_TIME_OF_DAY) continue
    const hours = events.map((event) => new Date(time(event.ts) + KST_OFFSET_MS).getUTCHours())
    const share = (inRange: (hour: number) => boolean) => (hours.filter(inRange).length / hours.length) * 100
    const extra = peakHour(hours)
    owls.push({ subject: name, value: share((hour) => hour < 5), extra })
    larks.push({ subject: name, value: share((hour) => hour >= 6 && hour < 12), extra })
  }
  const best = (candidates: Candidate[]) =>
    top(rankCandidates(candidates.filter((c) => (c.value ?? 0) > 0), higher, data.names), 1)
  return [
    { key: 'owl', entries: best(owls) },
    { key: 'lark', entries: best(larks) },
  ]
}

function oneShot({ data, reflectionEvents }: Context): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const events = reflectionEvents.get(name) ?? []
    const opens = events.filter((event) => event.event === 'open')
    const submits = events.filter((event) => event.event === 'submit')
    if (opens.length !== 1 || submits.length !== 1) continue
    // A draft from an earlier session means the writing began before this open.
    if (data.snapshot[name]?.answeredCount || opens[0].chars > 0) continue
    const saves = events.filter((event) => event.event === 'save')
    if (saves.some((save, i) => i > 0 && save.chars < saves[i - 1].chars)) continue
    const duration = seconds(time(opens[0].ts), time(submits[0].ts))
    if (duration >= 0) candidates.push({ subject: name, value: duration, extra: opens.length })
  }
  return { key: 'oneShot', entries: top(rankCandidates(candidates, lower, data.names), 1) }
}

function firstTime(list: string[] | undefined): number | undefined {
  return list && list.length > 0 ? Math.min(...list.map(time)) : undefined
}

function speedrun({ data, reflectionEvents, mandalaEvents }: Context): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const reflectionFirstEvent = reflectionEvents.get(name)?.[0]
    const mandalaFirstEvent = mandalaEvents.get(name)?.[0]
    const reflectionSubmit = firstTime(data.submissions.reflection[name])
    const mandalaSubmit = firstTime(data.submissions.mandala[name])
    if (!reflectionFirstEvent || !mandalaFirstEvent || reflectionSubmit === undefined || mandalaSubmit === undefined) continue
    const reflectionStart = time(reflectionFirstEvent.ts)
    const mandalaStart = time(mandalaFirstEvent.ts)
    if (reflectionSubmit < reflectionStart || mandalaSubmit < mandalaStart) continue
    const total = seconds(Math.min(reflectionStart, mandalaStart), Math.max(reflectionSubmit, mandalaSubmit))
    if (total >= 0) candidates.push({ subject: name, value: total })
  }
  return { key: 'speedrun', entries: top(rankCandidates(candidates, lower, data.names), 1) }
}

const STRETCH_END_EVENTS = ['quest_enter', 'submit', 'open']

// Seconds each person spent per question: from a quest_enter to the next
// quest_enter/submit/open, else to the person's last event. A stretch of
// LONGEST_DWELL_S or more is treated as the tab left open and dropped.
function dwellByQuest(reflectionEvents: Map<string, TrackEvent[]>): Map<string, number[]> {
  const perQuest = new Map<string, number[]>()
  for (const events of reflectionEvents.values()) {
    const totals = new Map<string, number>()
    events.forEach((event, i) => {
      if (event.event !== 'quest_enter') return
      const next = events.slice(i + 1).find((later) => STRETCH_END_EVENTS.includes(later.event)) ?? events[events.length - 1]
      if (next === event) return
      const stretch = seconds(time(event.ts), time(next.ts))
      if (stretch >= LONGEST_DWELL_S) return
      totals.set(event.quest, (totals.get(event.quest) ?? 0) + stretch)
    })
    for (const [quest, total] of totals) {
      const list = perQuest.get(quest)
      if (list) list.push(total)
      else perQuest.set(quest, [total])
    }
  }
  return perQuest
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function questDifficulty({ data, reflectionEvents }: Context): AwardPanel[] {
  const known = new Set(data.names)
  const skippers = new Map<string, Set<string>>(REFLECTION_QUESTS.map((quest) => [quest.id, new Set<string>()]))
  for (const [name, events] of reflectionEvents) {
    for (const event of events) if (event.event === 'skip') skippers.get(event.quest)?.add(name)
  }
  for (const [name, entry] of Object.entries(data.snapshot)) {
    if (!known.has(name)) continue
    for (const id of entry.skipped) skippers.get(id)?.add(name)
  }
  const dwell = dwellByQuest(reflectionEvents)
  const order = REFLECTION_QUESTS.map((quest) => quest.id)
  const candidates = order.map((id): Candidate => {
    const totals = dwell.get(id)
    const base = { subject: id, value: skippers.get(id)?.size ?? 0 }
    return totals && totals.length > 0 ? { ...base, extra: median(totals) } : base
  })
  const hardest = rankCandidates(
    candidates.filter((c) => (c.value ?? 0) > 0).map(({ subject, value }) => ({ subject, value })),
    higher,
    order,
  )
  const hasDwell = candidates.some((c) => c.extra !== undefined)
  const easiest = hasDwell
    ? rankCandidates(
        candidates,
        // Infinity - Infinity is NaN, which `|| 0` turns into a tie: two questions without dwell data are equal.
        (a, b) => lower(a, b) || (a.extra ?? Infinity) - (b.extra ?? Infinity) || 0,
        order,
      )
    : []
  return [
    { key: 'hardest', entries: top(hardest, 1) },
    { key: 'easiest', entries: top(easiest, 1) },
  ]
}

function longShortText({ data }: Context): AwardPanel[] {
  const longest: Candidate[] = []
  const shortest: Candidate[] = []
  for (const name of data.names) {
    const state = data.reflections[name]
    if (!state) continue
    const stats = textStatsOf(state)
    if (stats.answeredCount > 0) longest.push({ subject: name, value: stats.totalChars })
    if (stats.answeredCount === REFLECTION_QUESTS.length) shortest.push({ subject: name, value: stats.totalChars })
  }
  return [
    { key: 'longest', entries: top(rankCandidates(longest, higher, data.names), 1) },
    { key: 'shortest', entries: top(rankCandidates(shortest, lower, data.names), 1) },
  ]
}

function bragMaster({ data }: Context): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const state = data.reflections[name]
    const chars = state ? textStatsOf(state).bragChars : 0
    if (chars > 0) candidates.push({ subject: name, value: chars })
  }
  return { key: 'main', entries: top(rankCandidates(candidates, higher, data.names), TOP_N) }
}

function lastFixer({ data }: Context): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const submissions = data.submissions.reflection[name] ?? []
    if (submissions.length < 2) continue
    candidates.push({ subject: name, value: Math.max(...submissions.map(time)), extra: submissions.length })
  }
  return { key: 'main', entries: top(rankCandidates(candidates, higher, data.names), TOP_N) }
}

// The slowStarter 'fast' panel: seconds from the link share to each person's first reflection submission,
// the smallest wins; a submission before the share counts as 0.
function submitFirst(data: ResultsData): AwardPanel {
  const candidates: Candidate[] = []
  for (const name of data.names) {
    const first = firstTime(data.submissions.reflection[name])
    if (first !== undefined) candidates.push({ subject: name, value: Math.max(0, seconds(SHARE_TIME_MS, first)) })
  }
  return { key: 'fast', entries: top(rankCandidates(candidates, lower, data.names), 1) }
}

function submitLast({ data }: Context): AwardPanel {
  const pending: string[] = []
  const submitted: Candidate[] = []
  for (const name of data.names) {
    const first = firstTime(data.submissions.reflection[name])
    if (first === undefined) pending.push(name)
    else submitted.push({ subject: name, value: seconds(SHARE_TIME_MS, first) })
  }
  const pendingEntries: RankedEntry[] = pending.map((subject) => ({ rank: 1, subject, value: null }))
  const submittedEntries = rankCandidates(submitted, higher, data.names).map((entry) => ({
    ...entry,
    rank: entry.rank + pending.length,
  }))
  return { key: 'main', entries: top([...pendingEntries, ...submittedEntries], 1) }
}

export function computeAwards(data: ResultsData, now: Date): AwardScreen[] {
  const known = new Set(data.names)
  const context: Context = {
    data,
    now,
    reflectionEvents: groupEvents(data.events, known, 'reflection'),
    mandalaEvents: groupEvents(data.events, known, 'mandala'),
  }
  const panelsOf: Record<AwardScreenId, () => AwardPanel[]> = {
    slowStarter: () => slowStarter(context),
    backAndForth: () => [backAndForth(context)],
    owlLark: () => owlLark(context),
    quickClear: () => [oneShot(context), speedrun(context)],
    questDifficulty: () => questDifficulty(context),
    longShortText: () => longShortText(context),
    bragMaster: () => [bragMaster(context)],
    lastFixer: () => [lastFixer(context)],
    submitLast: () => [submitLast(context)],
  }
  return awardScreenOrder
    .map((id) => ({ id, panels: panelsOf[id]() }))
    .filter((screen) => screen.panels.some((panel) => panel.entries.length > 0))
}
