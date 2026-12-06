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
    checkUrls(file, data)
    if (seen.has(id)) throw new ContentError(`${file}: duplicate id "${id}"`)
    seen.add(id)
    const entry: Record<string, unknown> = {}
    for (const key of INDEX_FIELDS) if (data[key] !== undefined) entry[key] = data[key]
    return entry
  })
}

/** Frontmatter keys that hold a link the app renders as `href`: `url`, `archived_url`, and so on. */
const isUrlKey = (key: string) => key === 'url' || key.endsWith('_url')

/**
 * Rejects any link in the frontmatter that isn't an absolute http(s) URL. Vue doesn't sanitize
 * `:href`, so a `javascript:` or `data:` URL in a contributed entry would run script when a
 * reader clicks the source link. Runs in every build, whatever other content checks are skipped.
 */
export function checkUrls(file: string, data: unknown, path = ''): void {
  if (Array.isArray(data)) {
    data.forEach((item, i) => checkUrls(file, item, `${path}[${i}]`))
    return
  }
  if (data === null || typeof data !== 'object') return
  for (const [key, value] of Object.entries(data)) {
    const where = path ? `${path}.${key}` : key
    if (isUrlKey(key) && value !== undefined && value !== null && !isHttpUrl(value)) {
      throw new ContentError(`${file}: ${where} must be an http(s) URL, got ${JSON.stringify(value)}`)
    }
    checkUrls(file, value, where)
  }
}

/**
 * The link is rendered as written, so it must be absolute exactly as written. The URL parser alone
 * isn't enough: it reads `https:example.org` as `https://example.org`, while a browser resolves that
 * same `href` against the page, to a path on the atlas itself.
 */
function isHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !/^https?:\/\/[^/\\]/i.test(value)) return false
  try {
    const { protocol, hostname } = new URL(value)
    return (protocol === 'https:' || protocol === 'http:') && hostname !== ''
  } catch {
    return false
  }
}
