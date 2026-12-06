import { describe, expect, it } from 'vitest'
import {
  compareByStart,
  countByCountry,
  entriesForCountry,
  interventionIndex,
  loadCountry,
  startYear,
} from '@/data/content'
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

  it('lazy-loads full documents for a country', async () => {
    const [first] = interventionIndex
    const docs = await loadCountry(first!.countries[0]!)
    expect(docs.some((d) => d.id === first!.id)).toBe(true)
    expect(docs[0]!.sources.length).toBeGreaterThan(0)
    expect(typeof docs[0]!.body).toBe('string')
  })
})
