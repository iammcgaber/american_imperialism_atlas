/**
 * The one parser for Pandoc-style citations, shared by the content checks
 * (`validate.ts`) and the app's renderer (`src/data/citations.ts`), so a
 * citation that passes `pnpm content:check` is always shown with its source.
 *
 * Supported, as in Pandoc: `[@key]`, `[@key, p. 4]`, `[@a; @b, ch. 3]`,
 * `[see @key, p. 4]` (a prefix before the key) and `[-@key]` (suppressed
 * author, shown like `[@key]`). Anything else inside brackets that mentions
 * `@` is reported by the checks as unsupported rather than silently dropped.
 */

/** A bracketed group that contains an `@`: a citation, or an attempt at one. */
export const CITATION_GROUP = /\[([^\]\n]*?@[^\]\n]*)\]/g

const ITEM = /^(?:([^@]*?\S)\s+)?-?@([a-z0-9]+(?:-[a-z0-9]+)*)(?:\s*,\s*([^@]+?))?\s*$/

export interface CitationItem {
  key: string
  /** Text before the key, e.g. "see". */
  prefix?: string
  /** Page or other locator, e.g. "p. 4". */
  locator?: string
}

export type ParsedGroup = { ok: true; items: CitationItem[] } | { ok: false }

/** Parse the inside of one bracketed group (without the brackets). */
export function parseCitationGroup(inner: string): ParsedGroup {
  const items: CitationItem[] = []
  for (const part of inner.split(';')) {
    const match = ITEM.exec(part.trim())
    if (!match) return { ok: false }
    items.push({ key: match[2]!, prefix: match[1] || undefined, locator: match[3] || undefined })
  }
  return { ok: true, items }
}

export interface FoundGroup {
  /** The whole match, brackets included. */
  text: string
  index: number
  parsed: ParsedGroup
}

/** Every bracketed group in a piece of Markdown that contains an `@`, parsed. */
export function findCitationGroups(markdown: string): FoundGroup[] {
  return [...markdown.matchAll(CITATION_GROUP)].map((match) => ({
    text: match[0],
    index: match.index,
    parsed: parseCitationGroup(match[1]!),
  }))
}
