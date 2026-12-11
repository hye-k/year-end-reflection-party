import { describe, expect, it } from 'vitest'
import { createDraft } from './serialize'
import { buildResultsData, type RawSheets } from './resultsData'

const DRAFT_HEADER = ['key', 'name', 'form', 'savedAt', 'json']
const EVENT_HEADER = ['ts', 'name', 'form', 'event', 'quest', 'answered', 'chars']

function draftRow(form: 'reflection' | 'mandala', name: string, data: unknown, savedAt = '2026-11-14T01:00:00.000Z'): string[] {
  const draft = createDraft(form, name, data, new Date(savedAt))
  return [`${form}:${name}`, name, form, savedAt, JSON.stringify(draft)]
}

function raw(overrides: Partial<RawSheets> = {}): RawSheets {
  return {
    names: [['name'], ['가'], ['나']],
    drafts: [DRAFT_HEADER],
    draftsBk: [DRAFT_HEADER],
    reflection: [['timestamp', 'name']],
    mandala: [['timestamp', 'name']],
    events: [EVENT_HEADER],
    ...overrides,
  }
}

describe('buildResultsData', () => {
  it('reads names in order and skips the header and blanks', () => {
    const data = buildResultsData(raw({ names: [['name'], ['가'], [''], [' 나 '], []] }))
    expect(data.names).toEqual(['가', '나'])
  })

  it('keeps the first occurrence of a repeated name', () => {
    const data = buildResultsData(raw({ names: [['name'], ['가'], ['나'], ['가']] }))
    expect(data.names).toEqual(['가', '나'])
  })

  describe('events', () => {
    it('collapses duplicate rows', () => {
      const row = ['2026-11-14T00:00:00.000Z', '가', 'reflection', 'open', '', '0', '0']
      const data = buildResultsData(raw({ events: [EVENT_HEADER, row, [...row]] }))
      expect(data.events).toHaveLength(1)
    })

    it('sorts by time and turns counts into numbers', () => {
      const data = buildResultsData(
        raw({
          events: [
            EVENT_HEADER,
            ['2026-11-14T00:02:00.000Z', '가', 'reflection', 'save', '', '3', '40'],
            ['2026-11-14T00:01:00.000Z', '가', 'reflection', 'open', '', '0', '0'],
          ],
        }),
      )
      expect(data.events.map((e) => e.event)).toEqual(['open', 'save'])
      expect(data.events[1]).toMatchObject({ answered: 3, chars: 40 })
    })

    it('reads a row with omitted trailing cells', () => {
      const data = buildResultsData(raw({ events: [EVENT_HEADER, ['2026-11-14T00:00:00.000Z', '가', 'mandala', 'open']] }))
      expect(data.events).toEqual([
        { ts: '2026-11-14T00:00:00.000Z', name: '가', form: 'mandala', event: 'open', quest: '', answered: 0, chars: 0 },
      ])
      expect(data.warnings).toEqual([])
    })

    it('drops a row with an unreadable ts and warns', () => {
      const data = buildResultsData(raw({ events: [EVENT_HEADER, ['nope', '가', 'reflection', 'open', '', '0', '0']] }))
      expect(data.events).toEqual([])
      expect(data.warnings).toHaveLength(1)
      expect(data.warnings[0]).not.toContain('nope')
    })

    it('drops a row with an unknown form or event and warns', () => {
      const data = buildResultsData(
        raw({
          events: [
            EVENT_HEADER,
            ['2026-11-14T00:00:00.000Z', '가', 'other', 'open', '', '0', '0'],
            ['2026-11-14T00:00:00.000Z', '가', 'reflection', 'weird', '', '0', '0'],
          ],
        }),
      )
      expect(data.events).toEqual([])
      expect(data.warnings).toHaveLength(2)
    })
  })

  it('never treats a header row as data', () => {
    const data = buildResultsData(raw())
    expect(data.names).toEqual(['가', '나'])
    expect(data.events).toEqual([])
    expect(data.reflections).toEqual({})
    expect(data.snapshot).toEqual({})
    expect(data.submissions).toEqual({ reflection: {}, mandala: {} })
    expect(data.warnings).toEqual([])
  })

  describe('drafts', () => {
    it('drops a row with broken json and warns, keeping other rows', () => {
      const bad = ['k', '가', 'reflection', '2026-11-14T01:00:00.000Z', '{broken']
      const good = draftRow('reflection', '나', { answers: { 'warmup-food': '밥' }, skipped: [] })
      const data = buildResultsData(raw({ drafts: [DRAFT_HEADER, bad, good] }))
      expect(Object.keys(data.reflections)).toEqual(['나'])
      expect(data.reflections['나'].answers['warmup-food']).toBe('밥')
      expect(data.warnings).toHaveLength(1)
      expect(data.warnings[0]).not.toContain('broken')
    })

    it('warns about a short non-blank row in drafts but not a blank one', () => {
      const data = buildResultsData(raw({ drafts: [DRAFT_HEADER, [], ['a', 'b']] }))
      expect(data.warnings).toHaveLength(1)
    })

    it('drops a draft whose name is not in names and warns', () => {
      const data = buildResultsData(raw({ drafts: [DRAFT_HEADER, draftRow('reflection', '다', { answers: {} })] }))
      expect(data.reflections).toEqual({})
      expect(data.warnings).toHaveLength(1)
      expect(data.warnings[0]).not.toContain('다')
    })

    it('keeps the later draft for a repeated name', () => {
      const older = draftRow('reflection', '가', { answers: { 'warmup-food': 'old' } }, '2026-11-14T01:00:00.000Z')
      const newer = draftRow('reflection', '가', { answers: { 'warmup-food': 'new' } }, '2026-11-14T02:00:00.000Z')
      const data = buildResultsData(raw({ drafts: [DRAFT_HEADER, newer, older] }))
      expect(data.reflections['가'].answers['warmup-food']).toBe('new')
    })

    it('leaves out a mandala draft with no filled cell', () => {
      const empty = draftRow('mandala', '가', { goal: '', themes: [], actions: [] })
      const filled = draftRow('mandala', '나', { goal: '건강', themes: [], actions: [] })
      const data = buildResultsData(raw({ drafts: [DRAFT_HEADER, empty, filled] }))
      expect(Object.keys(data.mandalas)).toEqual(['나'])
      expect(data.warnings).toEqual([])
    })
  })

  describe('submissions', () => {
    it('keeps every re-submission in ascending order and only for known names', () => {
      const data = buildResultsData(
        raw({
          reflection: [
            ['timestamp', 'name'],
            ['2026-11-15T00:00:00.000Z', '가'],
            ['2026-11-14T00:00:00.000Z', '가'],
            ['2026-11-14T00:00:00.000Z', '다'],
          ],
          mandala: [['timestamp', 'name'], ['2026-11-16T00:00:00.000Z', '나']],
        }),
      )
      expect(data.submissions.reflection).toEqual({ 가: ['2026-11-14T00:00:00.000Z', '2026-11-15T00:00:00.000Z'] })
      expect(data.submissions.mandala).toEqual({ 나: ['2026-11-16T00:00:00.000Z'] })
    })

    it('drops rows with an unreadable timestamp or blank name and warns', () => {
      const data = buildResultsData(
        raw({ reflection: [['timestamp', 'name'], ['garbage', '가'], ['2026-11-14T00:00:00.000Z', ''], ['2026-11-14T00:00:00.000Z']] }),
      )
      expect(data.submissions.reflection).toEqual({})
      expect(data.warnings).toHaveLength(3)
    })
  })

  describe('snapshot (drafts_bk)', () => {
    const slots = (filled: number) => Array.from({ length: 5 }, (_, i) => (i < filled ? 'x' : ''))

    it('ignores empty and one-cell note rows without warnings', () => {
      const data = buildResultsData(raw({ draftsBk: [DRAFT_HEADER, [], ['note one'], ['note two']] }))
      expect(data.snapshot).toEqual({})
      expect(data.warnings).toEqual([])
    })

    it('counts answered questions from raw answers', () => {
      const rows = [
        draftRow('reflection', '가', { answers: { 'warmup-food': '', thanks: '' } }),
        draftRow('reflection', '나', {
          answers: { 'warmup-food': '  ', thanks: '고마워', 'first-tries': slots(1), brag: slots(0) },
        }),
      ]
      const data = buildResultsData(raw({ draftsBk: [DRAFT_HEADER, ...rows] }))
      expect(data.snapshot['가'].answeredCount).toBe(0)
      expect(data.snapshot['나'].answeredCount).toBe(2)
    })

    it('treats an empty answers object as zero', () => {
      const data = buildResultsData(raw({ draftsBk: [DRAFT_HEADER, draftRow('reflection', '가', { answers: {} })] }))
      expect(data.snapshot['가']).toEqual({ savedAt: '2026-11-14T01:00:00.000Z', answeredCount: 0, skipped: [] })
    })

    it('drops a snapshot draft with an unreadable savedAt and warns without row contents', () => {
      const good = draftRow('reflection', '가', { answers: { thanks: '비밀문장' } })
      const row = [...good.slice(0, 4), good[4].replace('2026-11-14T01:00:00.000Z', 'not-a-date')]
      const data = buildResultsData(raw({ draftsBk: [DRAFT_HEADER, row] }))
      expect(data.snapshot).toEqual({})
      expect(data.warnings).toHaveLength(1)
      expect(data.warnings[0]).toContain('drafts_bk')
      expect(data.warnings[0]).not.toContain('비밀문장')
    })

    it('has only reflection rows for known names and carries skipped', () => {
      const data = buildResultsData(
        raw({
          draftsBk: [
            DRAFT_HEADER,
            draftRow('reflection', '가', { answers: {}, skipped: ['thanks', 3, 'brag'] }),
            draftRow('mandala', '나', { goal: '건강' }),
            draftRow('reflection', '다', { answers: {} }),
          ],
        }),
      )
      expect(Object.keys(data.snapshot)).toEqual(['가'])
      expect(data.snapshot['가'].skipped).toEqual(['thanks', 'brag'])
      expect(data.warnings).toEqual([])
    })
  })
})
