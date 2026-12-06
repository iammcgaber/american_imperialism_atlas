import rawIndex from 'virtual:atlas-index'
import type { InterventionDocument, InterventionIndexEntry, PartialDate } from './types'

// One lazy chunk per intervention file; nothing loads until a country is opened.
// The build guarantees each file's id equals its file name (build/content-index.ts).
const modules = import.meta.glob<InterventionDocument>('/content/interventions/*.md', {
  import: 'default',
})
const loaders = new Map(
  Object.entries(modules).map(([path, load]) => [path.slice(path.lastIndexOf('/') + 1, -'.md'.length), load]),
)

/** YAML reads `start: 1953` as a number; content dates are always strings in the app. */
function normalizeDate(value: unknown): PartialDate | undefined {
  return value === undefined || value === null ? undefined : String(value)
}

function normalize<T extends InterventionIndexEntry>(entry: T): T {
  return {
    ...entry,
    countries: (entry.countries ?? []).map((c) => c.toUpperCase()),
    types: entry.types ?? [],
    start: normalizeDate(entry.start) ?? '',
    end: normalizeDate(entry.end),
  }
}

export const interventionIndex: InterventionIndexEntry[] = rawIndex.map(normalize)

export function startYear(date: PartialDate): number {
  return Number.parseInt(date.slice(0, 4), 10)
}

export function compareByStart(a: InterventionIndexEntry, b: InterventionIndexEntry): number {
  return a.start.localeCompare(b.start) || a.title.localeCompare(b.title)
}

/** Number of interventions per country code, for shading the map. */
export function countByCountry(index: InterventionIndexEntry[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const entry of index) {
    for (const code of entry.countries) counts.set(code, (counts.get(code) ?? 0) + 1)
  }
  return counts
}

export function entriesForCountry(index: InterventionIndexEntry[], code: string): InterventionIndexEntry[] {
  const upper = code.toUpperCase()
  return index.filter((entry) => entry.countries.includes(upper)).sort(compareByStart)
}

export async function loadIntervention(id: string): Promise<InterventionDocument> {
  const load = loaders.get(id)
  if (!load) throw new Error(`No content file for intervention "${id}"`)
  return normalize(await load())
}

export async function loadCountry(code: string): Promise<InterventionDocument[]> {
  const entries = entriesForCountry(interventionIndex, code)
  return Promise.all(entries.map((entry) => loadIntervention(entry.id)))
}
