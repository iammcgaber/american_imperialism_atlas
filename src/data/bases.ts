import type { MilitaryBase } from './types'

let loading: Promise<MilitaryBase[]> | undefined

/** Loads every base once, in its own chunk. */
export function loadBases(): Promise<MilitaryBase[]> {
  loading ??= import('./bases-data').then((module) => module.bases)
  // Let a failed load (a dropped connection) be retried.
  loading.catch(() => (loading = undefined))
  return loading
}

/** Bases in a country, persistent bases first, then by name. */
export function basesForCountry(bases: MilitaryBase[], code: string): MilitaryBase[] {
  const upper = code.toUpperCase()
  return bases
    .filter((base) => base.country === upper)
    .sort((a, b) => Number(b.category === 'persistent') - Number(a.category === 'persistent') || a.name.localeCompare(b.name, 'en'))
}

export const CATEGORY_LABELS = {
  persistent: 'Long-standing base',
  other: 'Newer or shared site',
} as const

export const CATEGORY_DESCRIPTIONS = {
  persistent: 'Used by the U.S. military for at least 15 years, with some U.S. control over the site.',
  other: 'Newer, or run by the host country, with a lasting U.S. presence or access.',
} as const
