/**
 * Every base in content/bases, bundled into one chunk. Import it only through `loadBases()` in
 * ./bases.ts, so the chunk loads the first time the bases layer or a country's base list is shown.
 */
import type { MilitaryBase } from './types'

const modules = import.meta.glob<MilitaryBase>('/content/bases/*.md', { import: 'default', eager: true })

/** YAML reads `opened: 1983` as a number; dates are always strings in the app. */
const asDate = (value: unknown) => (value === undefined || value === null ? undefined : String(value))

export const bases: MilitaryBase[] = Object.values(modules)
  .map((base) => ({
    ...base,
    country: base.country.toUpperCase(),
    other_names: base.other_names ?? [],
    related: base.related ?? [],
    opened: asDate(base.opened),
    closed: asDate(base.closed),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))
