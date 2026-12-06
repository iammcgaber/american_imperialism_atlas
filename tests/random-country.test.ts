import { describe, expect, it } from 'vitest'
import { COUNTRY_CODES, pickRandomCountry } from '@/data/countries'

const counts = new Map([
  ['IR', 2],
  ['GT', 1],
  ['CL', 1],
  ['ZZ', 3], // not a supported code, never picked
])

describe('pickRandomCountry', () => {
  it('only picks countries with documented interventions', () => {
    for (let i = 0; i < 50; i++) expect(['CL', 'GT', 'IR']).toContain(pickRandomCountry(counts))
  })

  it('covers the whole pool, including both ends of the random range', () => {
    expect(pickRandomCountry(counts, null, () => 0)).toBe('CL')
    expect(pickRandomCountry(counts, null, () => 0.5)).toBe('GT')
    expect(pickRandomCountry(counts, null, () => 0.999999)).toBe('IR')
    expect(pickRandomCountry(counts, null, () => 1)).toBe('IR')
  })

  it('never returns the country already open', () => {
    for (const r of [0, 0.3, 0.6, 0.99]) expect(pickRandomCountry(counts, 'GT', () => r)).not.toBe('GT')
  })

  it('returns the only documented country even when it is already open', () => {
    expect(pickRandomCountry(new Map([['IR', 1]]), 'IR')).toBe('IR')
  })

  it('falls back to any supported country when nothing is documented', () => {
    expect(pickRandomCountry(new Map(), null, () => 0)).toBe(COUNTRY_CODES[0])
    expect(COUNTRY_CODES).toContain(pickRandomCountry(new Map(), 'AD'))
    expect(pickRandomCountry(new Map(), 'AD', () => 0)).not.toBe('AD')
  })
})
