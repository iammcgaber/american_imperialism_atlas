import { describe, expect, it } from 'vitest'
import { mapQuery, parseLayers, parsePoint, withLayers } from '@/composables/useMapLayers'

describe('map layer URL state', () => {
  it('reads known layers only, once each', () => {
    expect(parseLayers('bases')).toEqual(['bases'])
    expect(parseLayers('bases,bases,nope')).toEqual(['bases'])
    expect(parseLayers(['nope', 'bases'])).toEqual(['bases'])
    expect(parseLayers(undefined)).toEqual([])
  })

  it('reads a selected point on a known layer', () => {
    expect(parsePoint('bases:kadena-air-base')).toEqual({ layer: 'bases', id: 'kadena-air-base' })
    expect(parsePoint('nope:kadena-air-base')).toBeNull()
    expect(parsePoint('bases:<script>')).toBeNull()
    expect(parsePoint(undefined)).toBeNull()
  })

  it('writes layers and point, keeping other keys and dropping empty ones', () => {
    expect(withLayers({ q: 'x', point: 'bases:a' }, ['bases'], null)).toEqual({ q: 'x', layers: 'bases' })
    expect(withLayers({ layers: 'bases' }, [], null)).toEqual({})
    expect(withLayers({}, ['bases'], 'bases:a')).toEqual({ layers: 'bases', point: 'bases:a' })
  })

  it('carries only the map state between map pages', () => {
    expect(mapQuery({ layers: 'bases', point: 'bases:a', other: '1' })).toEqual({ layers: 'bases', point: 'bases:a' })
    expect(mapQuery({ other: '1' })).toEqual({})
  })
})

describe('strikes layer registration', () => {
  it('accepts strike ids as points', () => {
    expect(parseLayers('bases,strikes')).toEqual(['bases', 'strikes'])
    expect(parsePoint('strikes:SO-20181025-0urtwyk')).toEqual({ layer: 'strikes', id: 'SO-20181025-0urtwyk' })
  })
})
