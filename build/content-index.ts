import { parseFrontmatter } from './frontmatter.ts'

export interface ContentFile {
  /** File name, e.g. "iran-1953-coup.md". */
  file: string
  source: string
}

/** Fields copied into the build-time index. Everything else loads lazily per country. */
export const INDEX_FIELDS = ['id', 'title', 'countries', 'start', 'end', 'types'] as const

export class ContentError extends Error {
  override name = 'ContentError'
}

/** The id every content file must declare: its file name without ".md". */
export function expectedId(file: string): string {
  return file.replace(/\.md$/, '')
}

/**
 * Checks that a file's frontmatter `id` exists and equals its file name, so URLs, the index and
 * the lazy-loaded module always agree. Throws a ContentError that fails the build or dev server.
 */
export function checkId(file: string, data: Record<string, unknown>): string {
  const expected = expectedId(file)
  if (data.id === undefined) throw new ContentError(`${file}: missing "id" (expected "${expected}")`)
  if (data.id !== expected) {
    throw new ContentError(`${file}: id "${String(data.id)}" must match the file name ("${expected}")`)
  }
  return expected
}

/** Builds the index of every intervention, rejecting missing, mismatched or duplicate ids. */
export function buildIndex(files: ContentFile[]): Record<string, unknown>[] {
  const seen = new Set<string>()
  return files.map(({ file, source }) => {
    const { data } = parseFrontmatter(source)
    const id = checkId(file, data)
    if (seen.has(id)) throw new ContentError(`${file}: duplicate id "${id}"`)
    seen.add(id)
    const entry: Record<string, unknown> = {}
    for (const key of INDEX_FIELDS) if (data[key] !== undefined) entry[key] = data[key]
    return entry
  })
}
