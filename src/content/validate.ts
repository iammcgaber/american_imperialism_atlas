/**
 * Parsing and validation for intervention entries. Pure functions with no
 * file system access, so the app, the CLI check and the tests share them.
 */
import { parseFrontmatter } from '../../build/frontmatter.ts'
import { interventionFrontmatterSchema, type Intervention } from './schema.ts'

export interface ContentIssue {
  file: string
  message: string
}

export type ParseResult = { ok: true; entry: Intervention; issues: [] } | { ok: false; issues: ContentIssue[] }

/** Longest quotation (in words) allowed from a third-party work. Keeps quotes short and attributed. */
export const MAX_QUOTE_WORDS = 50

/** A pandoc-style citation group: `[@key]`, `[@key, p. 12]`, `[@a; @b, ch. 3]`. */
const CITATION_GROUP = /\[[^\]\n]*?@[a-z0-9][^\]\n]*\]/g
const CITATION_KEY = /@([a-z0-9]+(?:-[a-z0-9]+)*)/g

/** Every citation key used in a piece of Markdown, in order of first use. */
export function citedKeys(markdown: string): string[] {
  const keys = new Set<string>()
  for (const group of markdown.match(CITATION_GROUP) ?? []) {
    for (const match of group.matchAll(CITATION_KEY)) keys.add(match[1]!)
  }
  return [...keys]
}

/**
 * The blocks of a Markdown body that state something and so must cite:
 * paragraphs, list items and block quotes. Headings, rules and comments are skipped.
 */
export function claimBlocks(body: string): string[] {
  const withoutComments = body.replace(/<!--[\s\S]*?-->/g, '')
  const blocks: string[] = []
  for (const chunk of withoutComments.split(/\r?\n\s*\r?\n/)) {
    const text = chunk.trim()
    if (!text || /^#{1,6}\s/.test(text) || /^(?:-{3,}|\*{3,}|_{3,})$/.test(text)) continue
    // Each list item is its own claim.
    if (/^\s*(?:[-*+]|\d+\.)\s/.test(text)) {
      blocks.push(...text.split(/\r?\n(?=\s*(?:[-*+]|\d+\.)\s)/).map((item) => item.trim()))
    } else {
      blocks.push(text)
    }
  }
  return blocks
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

/** Quotations longer than MAX_QUOTE_WORDS, from block quotes or “…” / "…" runs. */
export function longQuotes(body: string): string[] {
  const found: string[] = []
  const blockquote = body
    .split(/\r?\n/)
    .filter((line) => line.startsWith('>'))
    .map((line) => line.replace(/^>\s?/, ''))
    .join(' ')
  if (wordCount(blockquote) > MAX_QUOTE_WORDS) found.push(blockquote)
  for (const block of claimBlocks(body)) {
    for (const match of block.matchAll(/[“"]([^”"]+)[”"]/g)) {
      if (wordCount(match[1]!) > MAX_QUOTE_WORDS) found.push(match[1]!)
    }
  }
  return found
}

function excerpt(text: string): string {
  const flat = text.replace(/\s+/g, ' ')
  return flat.length > 70 ? `${flat.slice(0, 67)}...` : flat
}

/** Parse and validate one entry file. `file` is the path used in messages and for the id check. */
export function parseEntry(raw: string, file: string): ParseResult {
  const issues: ContentIssue[] = []
  const report = (message: string) => issues.push({ file, message })

  if (!/^---\r?\n/.test(raw)) {
    report('Missing YAML frontmatter between --- lines at the top of the file')
    return { ok: false, issues }
  }
  let split: ReturnType<typeof parseFrontmatter>
  try {
    split = parseFrontmatter(raw)
  } catch (error) {
    report(`Frontmatter is not valid YAML: ${(error as Error).message}`)
    return { ok: false, issues }
  }

  const parsed = interventionFrontmatterSchema.safeParse(split.data)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      report(`${issue.path.join('.') || '(frontmatter)'}: ${issue.message}`)
    }
    return { ok: false, issues }
  }
  const data = parsed.data
  const body = split.body

  const expectedId = file.split(/[\\/]/).pop()!.replace(/\.md$/, '')
  if (data.id !== expectedId) report(`id "${data.id}" must match the file name "${expectedId}.md"`)

  if (!body) report('The body is empty. Write the entry below the frontmatter, citing sources.')

  const sourceIds = new Set(data.sources.map((source) => source.id))
  const cited = citedKeys(body)
  for (const key of cited) {
    if (!sourceIds.has(key)) report(`Citation [@${key}] has no matching entry in sources`)
  }
  for (const id of sourceIds) {
    if (!cited.includes(id)) report(`Source "${id}" is listed but never cited in the body`)
  }

  for (const block of claimBlocks(body)) {
    if (citedKeys(block).length === 0) report(`Uncited claim: "${excerpt(block)}"`)
  }

  if (/!\[[^\]]*\]\(|<img\b|<iframe\b|<video\b/i.test(body)) {
    report('Images and embeds are not allowed in the body. Link videos in `videos` instead (see LICENSING.md).')
  }
  for (const quote of longQuotes(body)) {
    report(`Quotation over ${MAX_QUOTE_WORDS} words; summarize in your own words instead: "${excerpt(quote)}"`)
  }

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, entry: { ...data, body }, issues: [] }
}

/** Validate a whole set of entries, including checks across files. */
export function checkEntries(files: Record<string, string>): { entries: Intervention[]; issues: ContentIssue[] } {
  const entries: Intervention[] = []
  const issues: ContentIssue[] = []
  for (const [file, raw] of Object.entries(files)) {
    const result = parseEntry(raw, file)
    if (result.ok) entries.push(result.entry)
    else issues.push(...result.issues)
  }
  return { entries, issues }
}
