import { describe, expect, it } from 'vitest'
import { buildIndex, checkUrls, ContentError } from '../build/content-index'

const md = (front: string) => `---\n${front}\n---\nBody`

describe('buildIndex', () => {
  it('indexes files whose id matches the file name', () => {
    const index = buildIndex([{ file: 'a-1950.md', source: md('id: a-1950\ntitle: A\ncountries: [IR]\nstart: 1950\nsummary: long') }])
    expect(index).toEqual([{ id: 'a-1950', title: 'A', countries: ['IR'], start: 1950 }])
  })

  it('rejects a missing id', () => {
    expect(() => buildIndex([{ file: 'a.md', source: md('title: A') }])).toThrow(/missing "id"/)
  })

  it('rejects an id that differs from the file name (e.g. after a rename)', () => {
    expect(() => buildIndex([{ file: 'renamed.md', source: md('id: original') }])).toThrow(ContentError)
  })

  it('rejects duplicate ids', () => {
    // Only reachable if two files share a name in different case on case-insensitive filesystems,
    // but the check keeps the index unambiguous regardless.
    const file = { file: 'a.md', source: md('id: a') }
    expect(() => buildIndex([file, file])).toThrow(/duplicate id/)
  })
})

describe('checkUrls', () => {
  const entry = (sources: string) => md(`id: a\nsources:\n${sources}`)

  it('accepts http(s) links, nested in lists', () => {
    const source = entry('  - id: s\n    url: HTTPS://example.org/x\n    archived_url: http://web.archive.org/x')
    expect(() => buildIndex([{ file: 'a.md', source }])).not.toThrow()
  })

  it.each(['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<script>x</script>', 'vbscript:x', '//evil.example', 'example.org', '42', 'https:example.org/source', 'https:/example.org/source', 'https:///example.org', 'https:\\\\example.org', ' https://example.org'])(
    'rejects %s',
    (url) => {
      const source = entry(`  - id: s\n    url: ${JSON.stringify(url)}`)
      expect(() => buildIndex([{ file: 'a.md', source }])).toThrow(/sources\[0\]\.url must be an http\(s\) URL/)
    },
  )

  it('checks *_url keys and links outside sources', () => {
    expect(() => checkUrls('a.md', { videos: [{ archived_url: 'javascript:x' }] })).toThrow(ContentError)
    expect(() => checkUrls('a.md', { resources: [{ url: 123 }] })).toThrow(ContentError)
  })
})
