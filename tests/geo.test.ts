import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isCountryCode } from '@/data/countries'
import type { CountryCollection } from '@/data/geo'

const shapes: CountryCollection = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../public/geo/countries-110m.json'), 'utf8'),
)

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
