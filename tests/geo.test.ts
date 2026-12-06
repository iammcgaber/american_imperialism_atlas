import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isCountryCode } from '@/data/countries'
import type { CountryCollection, SmallCountry } from '@/data/geo'

const read = <T>(file: string): T =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, '../public/geo', file), 'utf8')) as T

const shapes = read<CountryCollection>('countries-110m.json')
const small = read<SmallCountry[]>('small-countries.json')
const shapeCodes = new Set(shapes.features.map((f) => f.properties.iso2))

describe('map boundaries', () => {
  it('give every clickable shape a supported country code', () => {
    const codes = shapes.features.map((f) => f.properties.iso2).filter((c): c is string => c !== null)
    for (const code of codes) expect(isCountryCode(code), code).toBe(true)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('leave only territories without an ISO code unselectable', () => {
    const missing = shapes.features.filter((f) => !f.properties.iso2).map((f) => f.properties.name)
    expect(missing.sort()).toEqual(['N. Cyprus', 'Somaliland'])
  })
})

describe('small-country markers', () => {
  it('covers sovereign states missing from the 1:110m shapes', () => {
    const codes = new Set(small.map((c) => c.iso2))
    // Grenada was the original gap; the rest are spot checks across regions.
    for (const code of ['GD', 'SG', 'BH', 'MT', 'AD', 'MH', 'PW', 'KN']) expect(codes).toContain(code)
  })

  it('marks which countries have no shape at all', () => {
    for (const country of small) expect(country.missing, country.iso2).toBe(!shapeCodes.has(country.iso2))
  })

  it('has one valid marker per supported country code', () => {
    const codes = small.map((c) => c.iso2)
    expect(new Set(codes).size).toBe(codes.length)
    for (const c of small) {
      expect(isCountryCode(c.iso2), c.iso2).toBe(true)
      expect(c.lat).toBeGreaterThanOrEqual(-90)
      expect(c.lat).toBeLessThanOrEqual(90)
      expect(c.lng).toBeGreaterThanOrEqual(-180)
      expect(c.lng).toBeLessThanOrEqual(180)
      expect(c.name).not.toBe('')
    }
  })

  it('leaves out countries with a large enough shape', () => {
    const codes = new Set(small.map((c) => c.iso2))
    for (const code of ['US', 'FR', 'CU', 'IR', 'TW']) expect(codes).not.toContain(code)
  })
})
