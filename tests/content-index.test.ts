import { describe, expect, it } from 'vitest'
import { buildIndex, ContentError } from '../build/content-index'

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
