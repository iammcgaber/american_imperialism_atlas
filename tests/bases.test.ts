import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkBases, parseBase } from '@/content/validate'
import { basesForCountry } from '@/data/bases'
import type { MilitaryBase } from '@/data/types'

const source = (id: string) => `  - id: ${id}
    type: report
    kind: secondary
    title: A report
    publisher: A research service
    url: https://example.org/${id}
    accessed: 2026-12-08`

function base({
  id = 'test-base',
  location = `location:
  lat: 26.35
  lon: 127.77
  precision: site
  wikidata: Q608289`,
  sources = [source('crs')],
  extra = '',
  body = '',
} = {}) {
  return `---
id: ${id}
name: Test Air Base
country: JP
category: persistent
${location}
sources:${sources.length ? `\n${sources.join('\n')}` : ' []'}
status: draft
last_reviewed: 2026-12-08
${extra}---
${body}`
}

const messages = (raw: string, file = 'content/bases/test-base.md') => {
  const result = parseBase(raw, file)
  return result.ok ? [] : result.issues.map((issue) => issue.message)
}

describe('base rules', () => {
  it('accepts a base with one source and no body', () => {
    expect(messages(base())).toEqual([])
  })

  it('needs at least one source', () => {
    expect(messages(base({ sources: [] })).join()).toMatch(/at least one source/)
  })

  it('needs a note for an approximate location', () => {
    const approximate = base().replace('precision: site', 'precision: approximate')
    expect(messages(approximate).join()).toMatch(/approximate location/)
    expect(messages(approximate.replace('status:', "location_note: 'Placed at the town.'\nstatus:"))).toEqual([])
  })

  it('needs a note when there is no location', () => {
    expect(messages(base({ location: '' })).join()).toMatch(/no location/)
    expect(messages(base({ location: "location_note: 'Not public.'" }))).toEqual([])
  })

  it('rejects a malformed Wikidata id and out-of-range coordinates', () => {
    expect(messages(base().replace('Q608289', 'kadena')).join()).toMatch(/Wikidata/)
    expect(messages(base().replace('lat: 26.35', 'lat: 126.35')).length).toBeGreaterThan(0)
  })

  it('checks the id against the file name', () => {
    expect(messages(base(), 'content/bases/other-base.md').join()).toMatch(/must match the file name/)
  })

  it('applies the citation rules to a body, but lets a source support only the frontmatter', () => {
    expect(messages(base({ sources: [source('crs'), source('extra')], body: 'Built in 1945 [@crs].' }))).toEqual([])
    expect(messages(base({ body: 'An uncited claim.' })).join()).toMatch(/Uncited claim/)
    expect(messages(base({ body: 'A claim [@missing].' })).join()).toMatch(/no matching entry/)
  })

  it('needs a closed date for a historical base, and treats a closed base as historical', () => {
    const historical = base().replace('category: persistent', 'category: historical')
    expect(messages(historical).join()).toMatch(/historical base needs a closed date/)
    expect(messages(historical.replace('status:', 'closed: 1963-12\nstatus:'))).toEqual([])
    expect(messages(base().replace('status:', 'closed: 1963\nstatus:')).join()).toMatch(/category: historical/)
  })

  it('rejects related links to entries that do not exist', () => {
    const files = { 'content/bases/test-base.md': base({ extra: 'related: [no-such-entry]\n' }) }
    expect(checkBases(files, ['iran-1953-coup']).issues.map((i) => i.message).join()).toMatch(/no-such-entry/)
    expect(checkBases(files, ['no-such-entry']).issues).toEqual([])
  })
})

describe('the bases in content/bases', () => {
  const dir = join(import.meta.dirname, '..', 'content')
  const read = (folder: string) =>
    Object.fromEntries(
      readdirSync(join(dir, folder))
        .filter((f) => f.endsWith('.md'))
        .map((f) => [`content/${folder}/${f}`, readFileSync(join(dir, folder, f), 'utf8')]),
    )
  const entryIds = Object.keys(read('interventions')).map((f) => f.split('/').pop()!.replace(/\.md$/, ''))
  const { bases, issues } = checkBases(read('bases'), entryIds)

  it('are all valid', () => {
    expect(issues).toEqual([])
  })

  it('match the 128 rows of the CRS table, each cited to its row', () => {
    const active = bases.filter((b) => b.category !== 'historical')
    expect(active).toHaveLength(128)
    const rows = active.map((b) => b.sources.find((s) => s.id === 'crs-r48123')?.pages)
    const numbers = rows.map((pages) => Number(/no\. (\d+)$/.exec(pages ?? '')?.[1]))
    expect(new Set(numbers).size).toBe(128)
    expect(Math.min(...numbers)).toBe(1)
    expect(Math.max(...numbers)).toBe(128)
  })
})

describe('basesForCountry', () => {
  const make = (id: string, country: string, category: MilitaryBase['category']) =>
    ({ id, name: id, country, category }) as MilitaryBase
  it('lists long-standing bases first, then newer sites, then historical bases, each by name', () => {
    const list = [
      make('e', 'JP', 'historical'),
      make('b', 'JP', 'other'),
      make('c', 'JP', 'persistent'),
      make('a', 'JP', 'persistent'),
      make('d', 'KR', 'persistent'),
    ]
    expect(basesForCountry(list, 'jp').map((b) => b.id)).toEqual(['a', 'c', 'b', 'e'])
  })
})
