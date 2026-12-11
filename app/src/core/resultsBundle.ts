import type { RawSheets } from './resultsData'

// Sheet tabs that make up the results data. Each file in app/results-data/ and each key of the encrypted bundle uses these names.
export const RESULT_SHEETS = ['names', 'drafts', 'drafts_bk', 'reflection', 'mandala', 'events'] as const

// Checks the decrypted bundle has every tab as a list of rows, then maps it to the shape buildResultsData expects.
export function toRawSheets(bundle: unknown): RawSheets {
  const record = (bundle ?? {}) as Record<string, unknown>
  for (const name of RESULT_SHEETS) {
    if (!Array.isArray(record[name])) throw new Error(`missing sheet: ${name}`)
  }
  return {
    names: record.names as string[][],
    drafts: record.drafts as string[][],
    draftsBk: record.drafts_bk as string[][],
    reflection: record.reflection as string[][],
    mandala: record.mandala as string[][],
    events: record.events as string[][],
  }
}
