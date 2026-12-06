import { afterEach, describe, expect, it, vi } from 'vitest'
import { countryPanelWidth } from '@/layout'

function mockWidth(width: number) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0)
    return { matches: width >= min, media: query } as MediaQueryList
  })
}

describe('countryPanelWidth', () => {
  afterEach(() => vi.restoreAllMocks())

  it('is 0 on phones, where the panel covers the screen', () => {
    mockWidth(390)
    expect(countryPanelWidth()).toBe(0)
  })

  it('leaves at least half the screen for the map on a portrait tablet', () => {
    mockWidth(768)
    expect(countryPanelWidth()).toBeLessThanOrEqual(768 / 2)
  })

  it('widens on larger screens', () => {
    mockWidth(1280)
    expect(countryPanelWidth()).toBe(480)
  })
})
