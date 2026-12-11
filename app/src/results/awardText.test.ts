import { describe, expect, it } from 'vitest'
import { awardScreenOrder } from '../core/awards'
import { AWARD_TEXTS, buildAwardTexts } from './awardText'

describe('award texts', () => {
  it('has copy for every award screen', () => {
    for (const id of awardScreenOrder) expect(AWARD_TEXTS[id].title).not.toBe('')
  })
  it('has a title and description for every panel of the two-panel screens', () => {
    expect(Object.keys(AWARD_TEXTS.quickClear.panels)).toEqual(['oneShot', 'speedrun'])
    expect(Object.keys(AWARD_TEXTS.slowStarter.panels)).toEqual(['slow', 'fast'])
    for (const id of ['quickClear', 'slowStarter'] as const) {
      for (const panel of Object.values(AWARD_TEXTS[id].panels)) {
        expect(panel.title).toBeTruthy()
        expect(panel.description).toBeTruthy()
      }
    }
  })
  it('requires a title on each panel of a two-panel screen', () => {
    const raw = { quickClear: { title: 'x', panels: { oneShot: { title: 'a', description: 'd' }, speedrun: { description: 'd' } } } }
    expect(() => buildAwardTexts(raw, ['quickClear'], { quickClear: ['oneShot', 'speedrun'] } as never)).toThrow('panels.speedrun.title')
  })
  it('throws a clear error for a missing id', () => {
    expect(() => buildAwardTexts({}, ['slowStarter'], { slowStarter: ['slow', 'fast'] } as never)).toThrow('awards.slowStarter.title is missing')
  })
  it('throws for a missing panel description', () => {
    expect(() => buildAwardTexts({ slowStarter: { title: 'x', panels: {} } }, ['slowStarter'], { slowStarter: ['slow', 'fast'] } as never)).toThrow('panels.slow.description')
  })
})
