import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assignIds, convertSheet, outletName, parseCsv, presidentName, toIsoDate } from '../scripts/build-strikes.mjs'
import { COUNTRY_BOUNDS, countStrikes, formatRange, radiusFor, strikesBetween, type Strike, type StrikeData } from '@/data/strikes'

const data = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../public/data/us-strikes.json'), 'utf8'),
) as StrikeData

describe('bundled strike data', () => {
  it('records its source and license', () => {
    expect(data.license).toBe('CC BY 4.0')
    expect(Object.keys(data.pages).sort()).toEqual(['LY', 'PK', 'SO', 'YE'])
    for (const url of Object.values(data.pages)) expect(url).toMatch(/^https:\/\/www\.newamerica\.org\//)
  })

  it('has unique ids, valid dates and sorted order', () => {
    const ids = data.strikes.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of data.strikes) expect(s.date, s.id).toMatch(/^(19|20)\d\d-\d\d-\d\d$/)
    const dates = data.strikes.map((s) => s.date)
    expect([...dates].sort()).toEqual(dates)
  })

  it('places every strike inside its country', () => {
    for (const s of data.strikes) {
      const [south, west, north, east] = COUNTRY_BOUNDS[s.country]
      expect(s.lat >= south && s.lat <= north && s.lng >= west && s.lng <= east, `${s.id} ${s.lat},${s.lng}`).toBe(true)
    }
  })

  it('keeps death ranges ordered, and the parts never exceed the total', () => {
    for (const s of data.strikes) {
      for (const part of [s.killed, s.militants, s.civilians, s.unknown]) {
        if (part) expect(part[0], s.id).toBeLessThanOrEqual(part[1])
      }
      const lows = [s.militants, s.civilians, s.unknown].reduce((n, p) => n + (p?.[0] ?? 0), 0)
      if (s.killed) expect(lows, s.id).toBeLessThanOrEqual(s.killed[1])
    }
  })

  it('counts strikes, not records', () => {
    expect(countStrikes(data.strikes)).toBeGreaterThan(data.strikes.length)
  })

  it('lists outlets as names, not links or link fragments', () => {
    for (const s of data.strikes) {
      for (const outlet of s.outlets) expect(outlet, s.id).not.toMatch(/^https?:|\.html?\b/i)
    }
  })
})

describe('build-strikes script', () => {
  it('parses quoted CSV fields', () => {
    expect(parseCsv('a,b\n"x, ""y""",z\r\n')).toEqual([
      ['a', 'b'],
      ['x, "y"', 'z'],
    ])
  })

  it('reads US-style and Excel serial dates', () => {
    expect(toIsoDate('7/4/2018')).toBe('2018-07-04')
    expect(toIsoDate('43919')).toBe('2020-03-29')
    expect(toIsoDate('soon')).toBeNull()
  })

  it('gives ids that survive a strike being added before them', () => {
    const strike = (date: string, place: string) => ({ country: 'SO', date, place, lat: 2, lng: 45 })
    const before = assignIds([strike('2018-01-01', 'A'), strike('2018-02-01', 'B'), strike('2018-02-01', 'B')])
    const after = assignIds([strike('2017-06-01', 'Z'), strike('2018-01-01', 'A'), strike('2018-02-01', 'B'), strike('2018-02-01', 'B')])
    expect(after.slice(1).map((s) => s.id)).toEqual(before.map((s) => s.id))
    expect(before[2]!.id).toBe(`${before[1]!.id}-2`)
    expect(before[0]!.id).toMatch(/^SO-20180101-[0-9a-z]{7}$/)
  })

  it('tidies outlet names and presidents', () => {
    expect(outletName('http')).toBeNull()
    expect(outletName('00.html?xid=rss-mostpopular')).toBeNull()
    expect(outletName('https://www.facebook.com/somepage/posts/1')).toBe('facebook.com')
    expect(outletName('AFP/ET')).toBe('AFP/ET')
    expect(presidentName('Trump (Term 1) (insufficient detail)')).toBe('Donald Trump (first term)')
    expect(presidentName('Obama')).toBe('Barack Obama')
  })

  it('keeps US strikes with coordinates and drops the rest', () => {
    const header = ['us_munitions', 'date_of_record', 'village', 'city_district', 'strike_type', 'geo_lat', 'geo_lon', 'total_low', 'total_high', 'source1']
    const rows = [
      header,
      ['US:', '43000', 'Sabratha', 'Sabratha', 'Drone or Air Strike', '32.79', '12.48', '40', '50', 'AFRICOM'],
      ['Non-US:', '43000', 'Sirte', 'Sirte', 'Drone or Air Strike', '31.2', '16.6', '1', '1', ''],
      ['US:', '43000', 'Unknown', 'Unknown', 'Drone or Air Strike', '', '', '1', '1', ''],
    ]
    const { strikes, dropped } = convertSheet('LY', rows)
    expect(strikes).toHaveLength(1)
    expect(strikes[0]).toMatchObject({ place: 'Sabratha', killed: [40, 50], outlets: ['AFRICOM'] })
    expect(dropped).toEqual({ 'not a US strike': 1, 'no coordinates': 1 })
  })
})

describe('strike helpers', () => {
  const strike = (killed: [number, number] | null, date = '2010-01-01') => ({ killed, date }) as Strike

  it('formats ranges', () => {
    expect(formatRange([3, 3])).toBe('3')
    expect(formatRange([3, 5])).toBe('3–5')
    expect(formatRange(null)).toBeNull()
  })

  it('sizes markers by deaths, within limits', () => {
    expect(radiusFor(strike(null))).toBe(4)
    expect(radiusFor(strike([0, 9]))).toBeGreaterThan(radiusFor(strike([0, 1])))
    expect(radiusFor(strike([0, 10_000]))).toBe(18)
  })

  it('filters by year range', () => {
    const list = [strike(null, '2004-06-17'), strike(null, '2011-01-01'), strike(null, '2026-12-01')]
    expect(strikesBetween(list, 2005, 2025)).toHaveLength(1)
  })
})

describe('StrikeDetail', () => {
  it('shows the counts and cites New America', async () => {
    const { mount } = await import('@vue/test-utils')
    const { default: StrikeDetail } = await import('@/components/StrikeDetail.vue')
    const { createMemoryHistory, createRouter } = await import('vue-router')
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'home', component: { template: '<div />' } },
        { path: '/country/:code', name: 'country', component: { template: '<div />' } },
      ],
    })
    await router.push('/?layers=strikes')
    const somalia = data.strikes.find((s) => s.country === 'SO' && s.killed && s.killed[1] > 0)!
    const wrapper = mount(StrikeDetail, {
      props: { strike: somalia, pages: data.pages, retrieved: data.retrieved, headingId: 'h' },
      global: { plugins: [router] },
    })
    expect(wrapper.get('h2').attributes('id')).toBe('h')
    expect(wrapper.text()).toContain('Reported killed')
    expect(wrapper.text()).toContain('Status unknown')
    expect(wrapper.text()).not.toContain('Not reported')
    const links = wrapper.findAll('a').map((a) => a.attributes('href'))
    expect(links).toContain('/country/SO?layers=strikes')
    expect(links).toContain(data.pages.SO)
  })
})
