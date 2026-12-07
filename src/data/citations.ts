/**
 * Turns a Markdown body with Pandoc citations (`[@key]`, `[@a, p. 4; @b]`) into
 * plain-text paragraphs with numbered references, for display. The output is
 * data rather than HTML, so templates render it with text interpolation and no
 * `v-html`.
 */
import { findCitationGroups } from '@/content/citation-syntax'
import type { Source } from './types'

export interface CitationRef {
  /** 1-based number of the source in the order it is first cited. */
  n: number
  sourceId: string
  /** Text before the key, e.g. "see". */
  prefix?: string
  /** Page or other locator, e.g. "p. 4". */
  locator?: string
}

export type Segment = { kind: 'text'; text: string } | { kind: 'cite'; refs: CitationRef[] }

export interface RenderedBody {
  paragraphs: Segment[][]
  /** Sources in citation order, numbered to match the references. */
  cited: Array<{ n: number; source: Source }>
}

/**
 * Removes HTML comments (authors' notes). The output is only ever rendered as
 * text, never as HTML, but this still repeats until nothing changes so that a
 * nested `<!-<!-- -->-` can't leave a comment opener behind.
 */
function stripComments(text: string): string {
  let previous: string
  do {
    previous = text
    text = text.replace(/<!--[\s\S]*?-->/g, '')
  } while (text !== previous)
  return text
}

/** Drops the Markdown markers a plain-text explanation might use (emphasis, links, comments). */
function plain(text: string): string {
  return stripComments(text)
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, '$1')
    .replace(/(\*\*|\*)(\S(?:.*?\S)?)\1/g, '$2')
}

export function renderCitedBody(body: string, sources: Source[]): RenderedBody {
  const byId = new Map(sources.map((source) => [source.id, source]))
  const numbers = new Map<string, number>()
  const cited: RenderedBody['cited'] = []

  const number = (id: string): number | undefined => {
    const source = byId.get(id)
    if (!source) return undefined
    if (!numbers.has(id)) {
      numbers.set(id, numbers.size + 1)
      cited.push({ n: numbers.size, source })
    }
    return numbers.get(id)
  }

  const paragraphs: Segment[][] = []
  for (const chunk of body.split(/\r?\n\s*\r?\n/)) {
    const text = plain(chunk).replace(/\s+/g, ' ').trim()
    if (!text || /^#{1,6}\s/.test(text)) continue
    const segments: Segment[] = []
    let last = 0
    for (const group of findCitationGroups(text)) {
      // Groups the content checks reject stay as written rather than vanish.
      if (!group.parsed.ok) continue
      const before = text.slice(last, group.index).replace(/\s+$/, '')
      if (before) segments.push({ kind: 'text', text: before })
      const refs: CitationRef[] = []
      for (const item of group.parsed.items) {
        const n = number(item.key)
        if (n !== undefined) refs.push({ n, sourceId: item.key, prefix: item.prefix, locator: item.locator })
      }
      if (refs.length) segments.push({ kind: 'cite', refs })
      last = group.index + group.text.length
    }
    const rest = text.slice(last)
    if (rest) segments.push({ kind: 'text', text: rest })
    paragraphs.push(segments)
  }
  return { paragraphs, cited }
}
