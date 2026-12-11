import type { Quest } from './content'
import type { ResultsData } from './resultsData'
import { hasText } from './textStats'

export interface Card {
  name: string
  personIndex: number
  lines: string[]
  answered: boolean
}

// FNV-1a, 32 bit
function hash(text: string): number {
  let value = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i)
    value = Math.imul(value, 0x01000193) >>> 0
  }
  return value
}

function readLines(raw: unknown, quest: Quest): string[] {
  const { input } = quest
  if (input.kind === 'text') return [typeof raw === 'string' ? raw.trim() : '']
  const given = Array.isArray(raw) ? raw : []
  return Array.from({ length: input.slotCount }, (_, i) => (typeof given[i] === 'string' ? given[i].trim() : ''))
}

export function buildCards(data: ResultsData, quest: Quest): Card[] {
  const cards = data.names.map((name, personIndex): Card => {
    const raw = data.reflections[name]?.answers[quest.id]
    return { name, personIndex, lines: readLines(raw, quest), answered: hasText(raw) }
  })
  const key = (card: Card) => hash(`${quest.id}|${card.name}`)
  return cards.sort((a, b) => key(a) - key(b) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}
