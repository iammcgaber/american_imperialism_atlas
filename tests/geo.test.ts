import { describe, expect, it } from 'vitest'
import type { CountryCollection, SmallCountry } from '@/data/geo'
import shapesJson from '../public/geo/countries-110m.json'
import smallJson from '../public/geo/small-countries.json'

const shapes = shapesJson as CountryCollection
const small = smallJson as SmallCountry[]
const shapeCodes = new Set(shapes.features.map((f) => f.properties.iso2))

describe('small-country markers', () => {
  it('covers sovereign states missing from the 1:110m shapes', () => {
    const codes = new Set(small.map((c) => c.iso2))
    // Grenada was the original gap; the rest are spot checks across regions.
    for (const code of ['GD', 'SG', 'BH', 'MT', 'AD', 'MH', 'PW', 'KN']) expect(codes).toContain(code)
  })

  it('marks which countries have no shape at all', () => {
    for (const country of small) expect(country.missing).toBe(!shapeCodes.has(country.iso2))
  })

  it('has one valid marker per ISO code', () => {
    const codes = small.map((c) => c.iso2)
    expect(new Set(codes).size).toBe(codes.length)
    for (const c of small) {
      expect(c.iso2).toMatch(/^[A-Z]{2}$/)
      expect(c.lat).toBeGreaterThanOrEqual(-90)
      expect(c.lat).toBeLessThanOrEqual(90)
      expect(c.lng).toBeGreaterThanOrEqual(-180)
      expect(c.lng).toBeLessThanOrEqual(180)
      expect(c.name).not.toBe('')
    }
  })

  it('leaves out countries with a large enough shape', () => {
    const codes = new Set(small.map((c) => c.iso2))
    for (const code of ['US', 'FR', 'CU', 'IR']) expect(codes).not.toContain(code)
  })
})
