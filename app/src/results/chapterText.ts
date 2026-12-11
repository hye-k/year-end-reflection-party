import ko from '../content/results.ko.json'
import { CHAPTER_COUNT } from '../core/showSteps'

export interface ChapterText {
  title: string
  subtitle: string
}

// Throws at load time when results.<lang>.json lacks copy for a chapter divider.
function load(): ChapterText[] {
  return Array.from({ length: CHAPTER_COUNT }, (_, index) => {
    const entry = ko.chapters[index] as Partial<ChapterText> | undefined
    if (!entry?.title || !entry.subtitle) throw new Error(`results.ko.json: chapters[${index}] needs title and subtitle`)
    return { title: entry.title, subtitle: entry.subtitle }
  })
}

export const CHAPTER_TEXTS = load()
