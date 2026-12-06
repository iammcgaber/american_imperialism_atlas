import { describe, expect, it } from 'vitest'
import { countryName, formatPartialDate, formatRange, formatType, isCountryCode } from '@/data/countries'
import { bucketFor } from '@/data/geo'

describe('formatting', () => {
  it('names countries from alpha-2 codes', () => {
    expect(countryName('IR')).toBe('Iran')
    expect(countryName('gt')).toBe('Guatemala')
  })

  it('validates alpha-2 codes', () => {
    expect(isCountryCode('IR')).toBe(true)
    expect(isCountryCode('IRN')).toBe(false)
    expect(isCountryCode('1')).toBe(false)
  })

  it('formats partial dates at their precision', () => {
    expect(formatPartialDate('1953')).toBe('1953')
    expect(formatPartialDate('1953-08')).toBe('August 1953')
    expect(formatPartialDate('1953-08-19')).toBe('August 19, 1953')
    expect(formatRange('1965', '1973')).toBe('1965 – 1973')
  })

  it('labels intervention types', () => {
    expect(formatType('covert-operation')).toBe('Covert operation')
  })

  it('buckets counts for the choropleth', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 20].map(bucketFor)).toEqual([0, 1, 2, 2, 3, 3, 4, 4])
  })
})
