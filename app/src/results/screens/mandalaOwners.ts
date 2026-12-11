import type { ResultsData } from '../../core/resultsData'

// People who have a non-empty mandala, in the order of data.names.
// resultsData only stores a mandala for a name in data.names, so this has the same length as Object.keys(data.mandalas).
export function mandalaOwners(data: ResultsData): string[] {
  return data.names.filter((name) => name in data.mandalas)
}
