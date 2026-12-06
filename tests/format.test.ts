import { describe, expect, it } from 'vitest'
import { COUNTRY_CODES, countryName, formatPartialDate, formatRange, formatType, isCountryCode } from '@/data/countries'
import { bucketFor } from '@/data/geo'

describe('formatting', () => {
  it('names countries from alpha-2 codes', () => {
    expect(countryName('IR')).toBe('Iran')
    expect(countryName('gt')).toBe('Guatemala')
  })

  it('accepts only supported, upper-case alpha-2 codes', () => {
    expect(isCountryCode('IR')).toBe(true)
    expect(isCountryCode('GD')).toBe(true)
    expect(isCountryCode('XK')).toBe(true)
    expect(isCountryCode('ir')).toBe(false)
    expect(isCountryCode('QQ')).toBe(false)
    expect(isCountryCode('SU')).toBe(false)
    expect(isCountryCode('IRN')).toBe(false)
  })

  it('lists 249 ISO codes plus Kosovo, each with an English name', () => {
    expect(COUNTRY_CODES).toHaveLength(250)
    expect(new Set(COUNTRY_CODES).size).toBe(250)
    for (const code of COUNTRY_CODES) expect(countryName(code), code).not.toBe(code)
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
