import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dateBound } from '@/content/schema'
import { checkEntries, citedKeys, claimBlocks, parseEntry } from '@/content/validate'

const source = (id: string, kind = 'primary') => `  - id: ${id}
    type: government-document
    kind: ${kind}
    title: A record
    publisher: An archive
    date: '1953'
    url: https://example.org/${id}
    accessed: 2026-12-06`

function entry({
  id = 'test-entry',
  sources = [source('alpha'), source('beta', 'secondary')],
  body = 'A claim [@alpha]. Another claim [@beta, p. 4].',
  extra = '',
} = {}) {
  return `---
id: ${id}
title: Test entry
countries: [IR]
start: 1953-08
types: [coup]
summary: A summary that is long enough to pass the minimum.
sources:
${sources.join('\n')}
status: draft
last_reviewed: 2026-12-06
${extra}---

${body}
`
}

const messages = (raw: string, file = 'content/interventions/test-entry.md') => {
  const result = parseEntry(raw, file)
  return result.ok ? [] : result.issues.map((issue) => issue.message)
}

describe('citedKeys', () => {
  it('reads single, located and grouped citations', () => {
    expect(citedKeys('One [@a-1]. Two [@b, p. 3; @c]. Not a citation: name@example.org.')).toEqual(['a-1', 'b', 'c'])
  })
})

describe('claimBlocks', () => {
  it('skips headings, rules and comments and splits list items', () => {
    const body = '## Heading\n\nParagraph.\n\n---\n\n<!-- note -->\n\n- one\n- two'
    expect(claimBlocks(body)).toEqual(['Paragraph.', '- one', '- two'])
  })
})

describe('dateBound', () => {
  it('expands partial dates', () => {
    expect(dateBound('1953', 'earliest')).toBe('1953-01-01')
    expect(dateBound('1953-08', 'latest')).toBe('1953-08-31')
    expect(dateBound('1953-08-19', 'latest')).toBe('1953-08-19')
  })
})

describe('parseEntry', () => {
  it('accepts a well-formed entry', () => {
    const result = parseEntry(entry(), 'content/interventions/test-entry.md')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.entry.videos).toEqual([])
      expect(result.entry.body).toContain('[@alpha]')
    }
  })

  it('rejects an entry with fewer than two sources', () => {
    expect(messages(entry({ sources: [source('alpha')], body: 'Claim [@alpha].' }))).toContain(
      'sources: Every entry needs at least two sources',
    )
  })

  it('requires a primary source', () => {
    const result = messages(entry({ sources: [source('alpha', 'secondary'), source('beta', 'secondary')] }))
    expect(result.some((message) => message.includes('primary source'))).toBe(true)
  })

  it('flags paragraphs without a citation', () => {
    const result = messages(entry({ body: 'Cited [@alpha] and [@beta].\n\nThis paragraph has no citation.' }))
    expect(result).toEqual(['Uncited claim: "This paragraph has no citation."'])
  })

  it('flags citations to unknown sources and sources never cited', () => {
    const result = messages(entry({ body: 'Claim [@alpha]. Claim [@gamma].' }))
    expect(result).toContain('Citation [@gamma] has no matching entry in sources')
    expect(result).toContain('Source "beta" is listed but never cited in the body')
  })

  it('requires the id to match the file name', () => {
    expect(messages(entry(), 'content/interventions/other-name.md')).toContain(
      'id "test-entry" must match the file name "other-name.md"',
    )
  })

  it('requires an access date for URLs', () => {
    const noAccess = source('alpha').replace(/\n {4}accessed: .*/, '')
    expect(messages(entry({ sources: [noAccess, source('beta')] }))).toContain(
      'sources.0.accessed: Add the date you checked the URL',
    )
  })

  it('rejects unsupported country codes', () => {
    const raw = entry().replace('countries: [IR]', 'countries: [SU]')
    expect(messages(raw).some((message) => message.startsWith('countries.0:'))).toBe(true)
  })

  it('rejects unknown fields so typos do not slip through', () => {
    expect(messages(entry({ extra: 'sauces: []\n' })).some((message) => message.includes('sauces'))).toBe(true)
  })

  it('rejects an end date before the start date', () => {
    expect(messages(entry({ extra: 'end: 1952\n' }))).toContain('end: end is before start')
  })

  it('allows an end in the same year as a month-precision start', () => {
    expect(messages(entry({ extra: 'end: 1953\n' }))).toEqual([])
  })

  it('rejects images in the body', () => {
    const result = messages(entry({ body: 'Claim [@alpha] [@beta].\n\n![photo](https://example.org/a.jpg) [@alpha]' }))
    expect(result.some((message) => message.startsWith('Images and embeds'))).toBe(true)
  })

  it('rejects long quotations', () => {
    const long = Array.from({ length: 60 }, (_, index) => `word${index}`).join(' ')
    const result = messages(entry({ body: `A source said "${long}" [@alpha] [@beta].` }))
    expect(result.some((message) => message.startsWith('Quotation over 50 words'))).toBe(true)
  })

  it('reports missing frontmatter', () => {
    expect(messages('Just text')).toEqual(['Missing YAML frontmatter between --- lines at the top of the file'])
  })
})

describe('related entries', () => {
  const file = (id: string) => `content/interventions/${id}.md`

  it('accepts links to entries that exist', () => {
    const { entries, issues } = checkEntries({
      [file('test-entry')]: entry({ extra: 'related: [other-entry]\n' }),
      [file('other-entry')]: entry({ id: 'other-entry' }),
    })
    expect(issues).toEqual([])
    expect(entries.find((e) => e.id === 'test-entry')?.related).toEqual(['other-entry'])
  })

  it('defaults to no links', () => {
    const result = parseEntry(entry(), file('test-entry'))
    expect(result.ok && result.entry.related).toEqual([])
  })

  it('rejects a link to a missing entry', () => {
    const { issues } = checkEntries({ [file('test-entry')]: entry({ extra: 'related: [no-such-entry]\n' }) })
    expect(issues.map((issue) => issue.message)).toContain('related: no entry "no-such-entry" in content/interventions')
  })

  it('rejects a link to itself', () => {
    expect(messages(entry({ extra: 'related: [test-entry]\n' }))).toContain('related: An entry cannot list itself as related')
  })
})

describe('content/interventions', () => {
  const dir = join(process.cwd(), 'content', 'interventions')
  const files = Object.fromEntries(
    readdirSync(dir)
      .filter((name) => name.endsWith('.md'))
      .map((name) => [`content/interventions/${name}`, readFileSync(join(dir, name), 'utf8')]),
  )

  it('has entries', () => {
    expect(Object.keys(files).length).toBeGreaterThan(0)
  })

  it('passes every content rule', () => {
    expect(checkEntries(files).issues).toEqual([])
  })
})
