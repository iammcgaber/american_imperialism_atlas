/**
 * Parsing and validation for intervention entries. Pure functions with no
 * file system access, so the app, the CLI check and the tests share them.
 */
import { parseFrontmatter } from '../../build/frontmatter.ts'
import type { z } from 'zod'
import { findCitationGroups } from './citation-syntax.ts'
import {
  baseFrontmatterSchema,
  interventionFrontmatterSchema,
  quizQuestionFrontmatterSchema,
  type Intervention,
  type MilitaryBase,
  type QuizQuestion,
} from './schema.ts'

export interface ContentIssue {
  file: string
  message: string
}

export type ParseResult = { ok: true; entry: Intervention; issues: [] } | { ok: false; issues: ContentIssue[] }

/** Longest quotation (in words) allowed from a third-party work. Keeps quotes short and attributed. */
export const MAX_QUOTE_WORDS = 50

/** Every citation key used in a piece of Markdown, in order of first use. */
export function citedKeys(markdown: string): string[] {
  const keys = new Set<string>()
  for (const group of findCitationGroups(markdown)) {
    if (group.parsed.ok) for (const item of group.parsed.items) keys.add(item.key)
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

/**
 * The citation and licensing rules for a Markdown body, shared by intervention
 * entries and quiz questions: every cited key exists, every source is cited,
 * every paragraph and list item cites, no images or embeds, no long quotations.
 */
export function checkBody(
  body: string,
  sources: readonly { id: string }[],
  report: (message: string) => void,
  { requireAllCited = true }: { requireAllCited?: boolean } = {},
): void {
  for (const group of findCitationGroups(body)) {
    if (!group.parsed.ok) {
      report(
        `Unsupported citation syntax "${group.text}". Use [@key], [@key, p. 4], [see @key] or [@a; @b] (see docs/citation-style.md)`,
      )
    }
  }

  const sourceIds = new Set(sources.map((source) => source.id))
  const cited = citedKeys(body)
  for (const key of cited) {
    if (!sourceIds.has(key)) report(`Citation [@${key}] has no matching entry in sources`)
  }
  for (const id of requireAllCited ? sourceIds : []) {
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
}

/**
 * Split a content file into frontmatter and body, validate the frontmatter with
 * `schema`, and check that its `id` matches the file name. Returns null after
 * reporting when the file can't be used.
 */
function readContentFile<T extends { id: string }>(
  raw: string,
  file: string,
  schema: z.ZodType<T>,
  report: (message: string) => void,
): { data: T; body: string } | null {
  if (!/^---\r?\n/.test(raw)) {
    report('Missing YAML frontmatter between --- lines at the top of the file')
    return null
  }
  let split: ReturnType<typeof parseFrontmatter>
  try {
    split = parseFrontmatter(raw)
  } catch (error) {
    report(`Frontmatter is not valid YAML: ${(error as Error).message}`)
    return null
  }

  const parsed = schema.safeParse(split.data)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      report(`${issue.path.join('.') || '(frontmatter)'}: ${issue.message}`)
    }
    return null
  }

  const expectedId = file.split(/[\\/]/).pop()!.replace(/\.md$/, '')
  if (parsed.data.id !== expectedId) report(`id "${parsed.data.id}" must match the file name "${expectedId}.md"`)
  return { data: parsed.data, body: split.body }
}

/** Parse and validate one entry file. `file` is the path used in messages and for the id check. */
export function parseEntry(raw: string, file: string): ParseResult {
  const issues: ContentIssue[] = []
  const report = (message: string) => issues.push({ file, message })

  const read = readContentFile(raw, file, interventionFrontmatterSchema, report)
  if (!read) return { ok: false, issues }
  const { data, body } = read

  if (!body) report('The body is empty. Write the entry below the frontmatter, citing sources.')
  checkBody(body, data.sources, report)

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, entry: { ...data, body }, issues: [] }
}

export type QuestionParseResult = { ok: true; question: QuizQuestion; issues: [] } | { ok: false; issues: ContentIssue[] }

/**
 * Parse and validate one quiz question. The body is the explanation shown after
 * the reader answers, and follows the same citation rules as an entry.
 */
export function parseQuestion(raw: string, file: string): QuestionParseResult {
  const issues: ContentIssue[] = []
  const report = (message: string) => issues.push({ file, message })

  const read = readContentFile(raw, file, quizQuestionFrontmatterSchema, report)
  if (!read) return { ok: false, issues }
  const { data, body } = read

  if (!body) report('The explanation is empty. Explain the answer below the frontmatter, citing sources.')
  checkBody(body, data.sources, report)

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, question: { ...data, body }, issues: [] }
}

/**
 * Validate the quiz questions. `interventionIds` are the known entry ids, so a
 * question's `related` links can't point at an entry that doesn't exist.
 */
export function checkQuestions(
  files: Record<string, string>,
  interventionIds: Iterable<string>,
): { questions: QuizQuestion[]; issues: ContentIssue[] } {
  const known = new Set(interventionIds)
  const questions: QuizQuestion[] = []
  const issues: ContentIssue[] = []
  for (const [file, raw] of Object.entries(files)) {
    const result = parseQuestion(raw, file)
    if (!result.ok) {
      issues.push(...result.issues)
      continue
    }
    const missing = result.question.related.filter((id) => !known.has(id))
    for (const id of missing) issues.push({ file, message: `related: no entry "${id}" in content/interventions` })
    if (missing.length === 0) questions.push(result.question)
  }
  return { questions, issues }
}

/**
 * Validate a whole set of entries, including checks across files: an entry's
 * `related` links can't point at an entry that doesn't exist.
 */
export function checkEntries(files: Record<string, string>): { entries: Intervention[]; issues: ContentIssue[] } {
  const parsed: Array<{ file: string; entry: Intervention }> = []
  const issues: ContentIssue[] = []
  for (const [file, raw] of Object.entries(files)) {
    const result = parseEntry(raw, file)
    if (result.ok) parsed.push({ file, entry: result.entry })
    else issues.push(...result.issues)
  }
  // Ids come from file names, so a link to an entry with problems of its own still resolves.
  const known = new Set(Object.keys(files).map((file) => file.split(/[\\/]/).pop()!.replace(/\.md$/, '')))
  const entries: Intervention[] = []
  for (const { file, entry } of parsed) {
    const missing = entry.related.filter((id) => !known.has(id))
    for (const id of missing) issues.push({ file, message: `related: no entry "${id}" in content/interventions` })
    if (missing.length === 0) entries.push(entry)
  }
  return { entries, issues }
}

export type BaseParseResult = { ok: true; base: MilitaryBase; issues: [] } | { ok: false; issues: ContentIssue[] }

/**
 * Parse and validate one base. The body is optional. When there is one, it follows the entry rules,
 * but a source may go uncited because it can support the frontmatter (name, category, location).
 */
export function parseBase(raw: string, file: string): BaseParseResult {
  const issues: ContentIssue[] = []
  const report = (message: string) => issues.push({ file, message })

  const read = readContentFile(raw, file, baseFrontmatterSchema, report)
  if (!read) return { ok: false, issues }
  const { data, body } = read

  if (body) checkBody(body, data.sources, report, { requireAllCited: false })

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, base: { ...data, body }, issues: [] }
}

/** Validate the bases. `interventionIds` are the known entry ids, for `related` links. */
export function checkBases(
  files: Record<string, string>,
  interventionIds: Iterable<string>,
): { bases: MilitaryBase[]; issues: ContentIssue[] } {
  const known = new Set(interventionIds)
  const bases: MilitaryBase[] = []
  const issues: ContentIssue[] = []
  for (const [file, raw] of Object.entries(files)) {
    const result = parseBase(raw, file)
    if (!result.ok) {
      issues.push(...result.issues)
      continue
    }
    const missing = result.base.related.filter((id) => !known.has(id))
    for (const id of missing) issues.push({ file, message: `related: no entry "${id}" in content/interventions` })
    if (missing.length === 0) bases.push(result.base)
  }
  return { bases, issues }
}
