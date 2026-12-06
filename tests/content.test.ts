import { describe, expect, it } from 'vitest'
import {
  compareByStart,
  countByCountry,
  entriesForCountry,
  interventionIndex,
  loadCountry,
  loadIntervention,
  startYear,
} from '@/data/content'
import { isCountryCode } from '@/data/countries'
import type { InterventionIndexEntry } from '@/data/types'

const entry = (id: string, countries: string[], start: string): InterventionIndexEntry => ({
  id,
  title: id,
  countries,
  start,
  types: [],
})

describe('content index', () => {
  it('is built from every file in content/interventions', () => {
    expect(interventionIndex.length).toBeGreaterThan(0)
    for (const item of interventionIndex) {
      expect(item.id).toMatch(/^[a-z0-9-]+$/)
      expect(item.countries.length).toBeGreaterThan(0)
      expect(typeof item.start).toBe('string')
    }
  })

  it('counts an intervention once for each country it spans', () => {
    const counts = countByCountry([entry('a', ['IR'], '1953'), entry('b', ['IR', 'GB'], '1941'), entry('c', ['GT'], '1954')])
    expect(counts.get('IR')).toBe(2)
    expect(counts.get('GB')).toBe(1)
    expect(counts.get('GT')).toBe(1)
    expect(counts.get('CL')).toBeUndefined()
  })

  it('finds a country case-insensitively and sorts by start date', () => {
    const index = [entry('later', ['CL'], '1973-09'), entry('earlier', ['CL'], '1970'), entry('other', ['IR'], '1953')]
    expect(entriesForCountry(index, 'cl').map((e) => e.id)).toEqual(['earlier', 'later'])
    expect([...index].sort(compareByStart)[0]!.id).toBe('other')
  })

  it('reads the year from partial dates', () => {
    expect(startYear('1953')).toBe(1953)
    expect(startYear('1954-06-27')).toBe(1954)
  })

  it('loads the full document for every indexed intervention, with matching ids', async () => {
    for (const entry of interventionIndex) {
      const doc = await loadIntervention(entry.id)
      expect(doc.id).toBe(entry.id)
      expect(doc.countries).toEqual(entry.countries)
      expect(typeof doc.body).toBe('string')
    }
  })

  it('loads every country that has entries', async () => {
    for (const code of countByCountry(interventionIndex).keys()) {
      const docs = await loadCountry(code)
      expect(docs.length).toBeGreaterThan(0)
      expect(docs.every((d) => d.countries.includes(code))).toBe(true)
    }
  })

  it('only uses supported country codes', () => {
    for (const entry of interventionIndex) {
      for (const code of entry.countries) expect(isCountryCode(code), `${entry.id}: ${code}`).toBe(true)
    }
  })
})
