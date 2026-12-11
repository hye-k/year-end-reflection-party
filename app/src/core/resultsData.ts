import type { TrackEvent, EventKind } from './events'
import { mandalaProgress, type MandalaState } from './mandala'
import type { ReflectionState } from './reflection'
import { hasText } from './textStats'
import { parseDraftJson, restoreMandalaState, restoreReflectionState, type Draft } from './serialize'

export interface RawSheets {
  names: string[][]
  drafts: string[][]
  draftsBk: string[][]
  reflection: string[][]
  mandala: string[][]
  events: string[][]
}

export interface SnapshotEntry {
  savedAt: string
  answeredCount: number
  skipped: string[]
}

export interface ResultsData {
  names: string[]
  reflections: Record<string, ReflectionState>
  mandalas: Record<string, MandalaState>
  snapshot: Record<string, SnapshotEntry>
  submissions: { reflection: Record<string, string[]>; mandala: Record<string, string[]> }
  events: TrackEvent[]
  warnings: string[]
}

const EVENT_KINDS: readonly string[] = ['open', 'quest_enter', 'skip', 'save', 'submit']

// The Sheets API drops trailing empty cells, so short rows are padded on read.
const cell = (row: string[], index: number) => (row[index] ?? '').trim()
const isBlankRow = (row: string[]) => row.every((value) => (value ?? '').trim() === '')
const dataRows = (rows: string[][]) => rows.slice(1).map((row, i) => ({ row, line: i + 2 }))
const isReadableTime = (value: string) => value !== '' && !Number.isNaN(Date.parse(value))
const byTime = (a: string, b: string) => Date.parse(a) - Date.parse(b)

function readDrafts(rows: string[][], tab: string, warnings: string[], strict: boolean): Draft[] {
  const drafts: Draft[] = []
  for (const { row, line } of dataRows(rows)) {
    if (isBlankRow(row)) continue
    if (row.length < 5) {
      if (strict) warnings.push(`${tab} ${line}행: 칸이 부족해서 건너뜀`)
      continue
    }
    const draft = parseDraftJson(row[4])
    if (!draft) {
      warnings.push(`${tab} ${line}행: json을 읽을 수 없어서 건너뜀`)
      continue
    }
    drafts.push(draft)
  }
  return drafts
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function snapshotEntry(draft: Draft): SnapshotEntry {
  const data = draft.data as Record<string, unknown>
  const answers = isRecord(data.answers) ? data.answers : {}
  const skipped = Array.isArray(data.skipped) ? data.skipped.filter((id): id is string => typeof id === 'string') : []
  return {
    savedAt: draft.savedAt,
    answeredCount: Object.values(answers).filter(hasText).length,
    skipped,
  }
}

function readSubmissions(rows: string[][], tab: string, names: Set<string>, warnings: string[]): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  for (const { row, line } of dataRows(rows)) {
    if (isBlankRow(row)) continue
    const name = cell(row, 1)
    const stamp = cell(row, 0)
    if (name === '' || !isReadableTime(stamp)) {
      warnings.push(`${tab} ${line}행: 시간이나 이름을 읽을 수 없어서 건너뜀`)
      continue
    }
    if (!names.has(name)) continue
    ;(result[name] ??= []).push(new Date(stamp).toISOString())
  }
  for (const list of Object.values(result)) list.sort(byTime)
  return result
}

function readEvents(rows: string[][], warnings: string[]): TrackEvent[] {
  const seen = new Set<string>()
  const events: TrackEvent[] = []
  for (const { row, line } of dataRows(rows)) {
    if (isBlankRow(row)) continue
    const [ts, name, form, event, quest] = [0, 1, 2, 3, 4].map((i) => cell(row, i))
    if (!isReadableTime(ts)) {
      warnings.push(`events ${line}행: 시간을 읽을 수 없어서 건너뜀`)
      continue
    }
    if ((form !== 'reflection' && form !== 'mandala') || !EVENT_KINDS.includes(event)) {
      warnings.push(`events ${line}행: form이나 event 값을 알 수 없어서 건너뜀`)
      continue
    }
    const key = [ts, name, form, event, quest].join('\u0000')
    if (seen.has(key)) continue
    seen.add(key)
    events.push({
      ts,
      name,
      form,
      event: event as EventKind,
      quest,
      answered: Number(cell(row, 5)) || 0,
      chars: Number(cell(row, 6)) || 0,
    })
  }
  return events.sort((a, b) => byTime(a.ts, b.ts))
}

export function buildResultsData(raw: RawSheets): ResultsData {
  const warnings: string[] = []
  const names = dataRows(raw.names)
    .map(({ row }) => cell(row, 0))
    .filter((name, index, all) => name !== '' && all.indexOf(name) === index)
  const known = new Set(names)

  const reflections: Record<string, ReflectionState> = {}
  const mandalas: Record<string, MandalaState> = {}
  const latest: Record<string, string> = {}
  for (const draft of readDrafts(raw.drafts, 'drafts', warnings, true)) {
    if (!known.has(draft.name)) {
      warnings.push('drafts: 이름 목록에 없는 이름의 draft를 건너뜀')
      continue
    }
    const slot = `${draft.form}:${draft.name}`
    if (slot in latest && Date.parse(latest[slot]) >= Date.parse(draft.savedAt)) continue
    latest[slot] = draft.savedAt
    if (draft.form === 'reflection') {
      reflections[draft.name] = restoreReflectionState(draft.data)
    } else {
      const state = restoreMandalaState(draft.data)
      if (mandalaProgress(state).filled > 0) mandalas[draft.name] = state
      else delete mandalas[draft.name]
    }
  }

  const snapshot: Record<string, SnapshotEntry> = {}
  for (const draft of readDrafts(raw.draftsBk, 'drafts_bk', warnings, false)) {
    if (draft.form !== 'reflection' || !known.has(draft.name)) continue
    if (!isReadableTime(draft.savedAt)) {
      warnings.push('drafts_bk: 저장 시각을 읽을 수 없는 draft를 건너뜀')
      continue
    }
    const entry = snapshotEntry(draft)
    const existing = snapshot[draft.name]
    if (!existing || Date.parse(entry.savedAt) > Date.parse(existing.savedAt)) snapshot[draft.name] = entry
  }

  return {
    names,
    reflections,
    mandalas,
    snapshot,
    submissions: {
      reflection: readSubmissions(raw.reflection, 'reflection', known, warnings),
      mandala: readSubmissions(raw.mandala, 'mandala', known, warnings),
    },
    events: readEvents(raw.events, warnings),
    warnings,
  }
}
