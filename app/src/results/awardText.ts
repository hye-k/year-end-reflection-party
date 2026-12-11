import ko from '../content/results.ko.json'
import { awardScreenOrder, type AwardScreenId } from '../core/awards'

export interface PanelText {
  title?: string
  description: string
}

export interface AwardText {
  title: string
  panels: Record<string, PanelText>
}

// Panel keys each award screen produces in core/awards.ts; copy for each must exist.
const PANEL_KEYS: Record<AwardScreenId, readonly string[]> = {
  slowStarter: ['slow', 'fast'],
  backAndForth: ['main'],
  owlLark: ['owl', 'lark'],
  quickClear: ['oneShot', 'speedrun'],
  questDifficulty: ['easiest', 'hardest'],
  longShortText: ['longest', 'shortest'],
  bragMaster: ['main'],
  lastFixer: ['main'],
  submitLast: ['main'],
}

type Raw = Record<string, { title?: string; panels?: Record<string, { title?: string; description?: string }> }>

// Throws at load time when a screen, panel, or required text is missing from results.<lang>.json.
export function buildAwardTexts(raw: Raw, ids: readonly AwardScreenId[], panelKeys: Record<AwardScreenId, readonly string[]>): Record<AwardScreenId, AwardText> {
  const result = {} as Record<AwardScreenId, AwardText>
  for (const id of ids) {
    const entry = raw[id]
    if (!entry?.title) throw new Error(`results.ko.json: awards.${id}.title is missing`)
    const panels: Record<string, PanelText> = {}
    for (const key of panelKeys[id]) {
      const panel = entry.panels?.[key]
      if (!panel?.description) throw new Error(`results.ko.json: awards.${id}.panels.${key}.description is missing`)
      if (panelKeys[id].length > 1 && !panel.title) throw new Error(`results.ko.json: awards.${id}.panels.${key}.title is missing`)
      panels[key] = { title: panel.title, description: panel.description }
    }
    result[id] = { title: entry.title, panels }
  }
  return result
}

export const AWARD_TEXTS = buildAwardTexts(ko.awards, awardScreenOrder, PANEL_KEYS)
