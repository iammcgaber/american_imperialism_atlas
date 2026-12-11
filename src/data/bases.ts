import type { MilitaryBase } from './types'

let loading: Promise<MilitaryBase[]> | undefined

/** Loads every base once, in its own chunk. */
export function loadBases(): Promise<MilitaryBase[]> {
  loading ??= import('./bases-data').then((module) => module.bases)
  // Let a failed load (a dropped connection) be retried.
  loading.catch(() => (loading = undefined))
  return loading
}

const CATEGORY_ORDER = { persistent: 0, other: 1, historical: 2 } as const

/** Bases in a country: long-standing bases first, then newer sites, then historical ones, each by name. */
export function basesForCountry(bases: MilitaryBase[], code: string): MilitaryBase[] {
  const upper = code.toUpperCase()
  return bases
    .filter((base) => base.country === upper)
    .sort((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.name.localeCompare(b.name, 'en'))
}

/** Whether the U.S. military still uses the base. */
export const isActive = (base: Pick<MilitaryBase, 'category'>) => base.category !== 'historical'

export const CATEGORY_LABELS = {
  persistent: 'Long-standing base',
  other: 'Newer or shared site',
  historical: 'Historical base',
} as const

export const CATEGORY_DESCRIPTIONS = {
  persistent: 'Used by the U.S. military for at least 15 years, with some U.S. control over the site.',
  other: 'Newer, or run by the host country, with a lasting U.S. presence or access.',
  historical: 'The U.S. military has left this base.',
} as const
