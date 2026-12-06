import type { Feature, FeatureCollection, Geometry } from 'geojson'

export interface CountryProperties {
  /** ISO 3166-1 alpha-2, or null for territories without one (e.g. Somaliland). */
  iso2: string | null
  iso3: string | null
  name: string
}

export type CountryFeature = Feature<Geometry, CountryProperties>
export type CountryCollection = FeatureCollection<Geometry, CountryProperties>

let cached: Promise<CountryCollection> | undefined

/** Natural Earth 1:110m boundaries, served from /public so they stay out of the JS bundle. */
export function loadCountryShapes(): Promise<CountryCollection> {
  cached ??= fetch(`${import.meta.env.BASE_URL}geo/countries-110m.json`).then((response) => {
    if (!response.ok) throw new Error(`Could not load map boundaries (${response.status})`)
    return response.json() as Promise<CountryCollection>
  })
  return cached
}

/** A country the 1:110m shapes leave out or draw too small to click, shown as a map marker instead. */
export interface SmallCountry {
  iso2: string
  iso3: string | null
  name: string
  lat: number
  lng: number
  /** True when the 1:110m data has no shape for it at all (e.g. Grenada). */
  missing: boolean
}

let cachedSmall: Promise<SmallCountry[]> | undefined

/** Label points for small countries, built from Natural Earth 1:50m by scripts/build-geo.mjs. */
export function loadSmallCountries(): Promise<SmallCountry[]> {
  cachedSmall ??= fetch(`${import.meta.env.BASE_URL}geo/small-countries.json`).then((response) => {
    if (!response.ok) throw new Error(`Could not load small countries (${response.status})`)
    return response.json() as Promise<SmallCountry[]>
  })
  return cachedSmall
}

/** Choropleth buckets for intervention counts. Index 0 means "none documented". */
export const COUNT_BUCKETS = [0, 1, 2, 4, 7] as const

export function bucketFor(count: number): number {
  let bucket = 0
  COUNT_BUCKETS.forEach((min, i) => {
    if (count >= min) bucket = i
  })
  return bucket
}
