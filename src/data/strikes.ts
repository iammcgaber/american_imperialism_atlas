/** A reported U.S. drone or air strike record, from New America's counterterrorism databases. */
export interface Strike {
  /**
   * Built from the record (country, date, and a hash of place and coordinates), so it survives a
   * refresh of the data, e.g. "SO-20181025-0urtwyk".
   */
  id: string
  /** ISO 3166-1 alpha-2 of the country struck. */
  country: 'PK' | 'YE' | 'SO' | 'LY'
  /** ISO date (YYYY-MM-DD). */
  date: string
  /** Village and region as reported, or null when only the country is known. */
  place: string | null
  lat: number
  lng: number
  /** How many strikes the record covers (usually 1). */
  strikes: number
  president: string | null
  /** Reported deaths as [low, high], or null when no figure was reported. */
  killed: [number, number] | null
  /**
   * New America's split of `killed`. Null means New America counts nobody in that group for this
   * strike ("none recorded"), not that the figure is missing.
   */
  militants: [number, number] | null
  civilians: [number, number] | null
  /** People the reports did not identify as militants or civilians. */
  unknown: [number, number] | null
  /** Group the strike reportedly targeted. */
  target: string | null
  /** News outlets and agencies New America cites for the strike. */
  outlets: string[]
}

export interface StrikeData {
  source: string
  license: string
  /** Date the sheets were downloaded. */
  retrieved: string
  /** New America's page for each country, which holds the full record and methodology. */
  pages: Record<Strike['country'], string>
  strikes: Strike[]
}

let cached: Promise<StrikeData> | undefined

/** Loads the strikes layer on first use; it is served from /public so it stays out of the JS bundle. */
export function loadStrikes(): Promise<StrikeData> {
  if (!cached) {
    cached = fetch(`${import.meta.env.BASE_URL}data/us-strikes.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load strike data (${response.status})`)
      return response.json() as Promise<StrikeData>
    })
    // Forget a failed load (offline, bad response) so that trying again fetches again.
    cached.catch(() => (cached = undefined))
  }
  return cached
}

/** "3", "3–5", or null when unknown. */
export function formatRange(range: [number, number] | null): string | null {
  if (!range) return null
  const [low, high] = range
  return low === high ? String(low) : `${low}–${high}`
}

/** Marker radius in pixels, growing with the square root of the reported deaths so area tracks the toll. */
export function radiusFor(strike: Strike): number {
  const deaths = strike.killed?.[1] ?? 0
  return Math.min(4 + Math.sqrt(deaths) * 1.5, 18)
}

/** How many strikes a list of records covers (a record can hold several). */
export function countStrikes(strikes: Strike[]): number {
  return strikes.reduce((n, s) => n + s.strikes, 0)
}

/** Strikes in a year range (inclusive). */
export function strikesBetween(strikes: Strike[], from: number, to: number): Strike[] {
  return strikes.filter((s) => {
    const year = Number(s.date.slice(0, 4))
    return year >= from && year <= to
  })
}

/** Rough bounding boxes [south, west, north, east], used to sanity-check coordinates. */
export const COUNTRY_BOUNDS: Record<Strike['country'], [number, number, number, number]> = {
  PK: [23.5, 60.8, 37.1, 77.9],
  YE: [12.0, 41.8, 19.0, 54.6],
  SO: [-1.7, 40.9, 12.0, 51.5],
  LY: [19.5, 9.3, 33.2, 25.2],
}
