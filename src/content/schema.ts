/**
 * Content schema for atlas entries.
 *
 * One Markdown file per intervention lives in `content/interventions/<id>.md`.
 * The YAML frontmatter is validated by `interventionFrontmatterSchema`; the
 * Markdown body is checked by `checkEntry` in `./validate.ts` (every paragraph
 * must cite a source, every cited key must exist).
 *
 * See CONTRIBUTING.md and docs/citation-style.md for the human-readable rules.
 */
import { z } from 'zod'
import { isCountryCode } from '../data/countries.ts'

/** Lowercase kebab-case identifier, e.g. `iran-1953-coup` or `frus-1952-54-iran`. */
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase kebab-case (a-z, 0-9, hyphens)')

/**
 * A partial ISO 8601 date: `1953`, `1953-08` or `1953-08-19`. A bare year
 * written without quotes parses as a YAML number, so numbers are accepted too.
 */
export const partialDateSchema = z.preprocess(
  (value) => (typeof value === 'number' ? String(value) : value),
  z.string().regex(/^\d{4}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/, 'Use YYYY, YYYY-MM or YYYY-MM-DD'),
)

/** A full ISO 8601 calendar date, used for access and review dates. */
export const isoDateSchema = z.iso.date()

/** ISO 3166-1 alpha-2 country code, uppercase, e.g. `IR`. */
export const countryCodeSchema = z
  .string()
  .refine(isCountryCode, 'Use a supported ISO 3166-1 alpha-2 code in upper case, e.g. IR (see src/data/countries.ts)')

const httpsUrl = z.url({ protocol: /^https?$/ })

export const INTERVENTION_TYPES = [
  'annexation',
  'assassination-plot',
  'bombing',
  'coup',
  'covert-operation',
  'diplomatic-support',
  'economic-pressure',
  'election-interference',
  'forced-removal',
  'invasion',
  'military-aid',
  'occupation',
  'raid',
  'sanctions',
  'torture',
  'war',
] as const
export const interventionTypeSchema = z.enum(INTERVENTION_TYPES)
export type InterventionType = z.infer<typeof interventionTypeSchema>

export const SOURCE_TYPES = [
  'archival-collection',
  'book',
  'book-chapter',
  'government-document',
  'journal-article',
  'news-article',
  'report',
  'video',
  'web-page',
] as const
export const sourceTypeSchema = z.enum(SOURCE_TYPES)

/**
 * A bibliographic source. Field names follow CSL-JSON loosely so the list can
 * be exported to Zotero or another reference manager later.
 */
export const sourceSchema = z
  .object({
    /** Citation key used in the body as `[@id]`. Unique within the entry. */
    id: slugSchema,
    type: sourceTypeSchema,
    title: z.string().min(1),
    /** People, as `Last, First`. Use `publisher` alone for institutional authors. */
    authors: z.array(z.string().min(1)).optional(),
    editors: z.array(z.string().min(1)).optional(),
    /** Journal, book, series or site the item appears in. */
    container: z.string().min(1).optional(),
    publisher: z.string().min(1).optional(),
    /** Publication date (YYYY, YYYY-MM or YYYY-MM-DD). Leave out only when the work is undated, e.g. some web pages. */
    date: partialDateSchema.optional(),
    edition: z.string().optional(),
    volume: z.string().optional(),
    issue: z.string().optional(),
    pages: z.string().optional(),
    isbn: z.string().optional(),
    doi: z.string().regex(/^10\.\d{4,9}\/\S+$/, 'DOI without the https://doi.org/ prefix').optional(),
    url: httpsUrl.optional(),
    /** Date the URL was last checked. Required whenever `url` is set. */
    accessed: isoDateSchema.optional(),
    /** Snapshot in the Internet Archive or another archive, in case the URL rots. */
    archived_url: httpsUrl.optional(),
    /** Primary sources are documents from the time or from the actors; secondary are scholarship and reporting. */
    kind: z.enum(['primary', 'secondary']),
    note: z.string().optional(),
  })
  .strict()
  .superRefine((source, ctx) => {
    if (source.url && !source.accessed) {
      ctx.addIssue({ code: 'custom', path: ['accessed'], message: 'Add the date you checked the URL' })
    }
    if (!source.url && !source.isbn && !source.doi && !source.publisher) {
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'A source needs a url, isbn, doi or publisher so readers can find it',
      })
    }
  })
export type Source = z.infer<typeof sourceSchema>

/**
 * A video shown on the entry. Videos are always embedded or linked from the
 * platform that hosts them, never downloaded into the repo.
 */
export const videoSchema = z
  .object({
    title: z.string().min(1),
    url: httpsUrl,
    /** Channel, broadcaster or filmmaker. */
    creator: z.string().min(1),
    date: partialDateSchema.optional(),
    platform: z.enum(['youtube', 'vimeo', 'archive-org', 'other']),
    note: z.string().optional(),
  })
  .strict()
export type Video = z.infer<typeof videoSchema>

/** Further reading or external resources (not a source for a claim). */
export const resourceSchema = z
  .object({
    title: z.string().min(1),
    url: httpsUrl,
    publisher: z.string().min(1),
    note: z.string().optional(),
  })
  .strict()
export type Resource = z.infer<typeof resourceSchema>

/** Expand a partial date to its earliest or latest full date so ranges compare correctly. */
export function dateBound(date: string, bound: 'earliest' | 'latest'): string {
  const [year, month, day] = date.split('-')
  if (day) return date
  if (month) return `${year}-${month}-${bound === 'earliest' ? '01' : '31'}`
  return bound === 'earliest' ? `${year}-01-01` : `${year}-12-31`
}

/** Rules for any list of sources: unique ids and at least one primary source. */
function checkSourceList(sources: Source[], ctx: z.RefinementCtx): void {
  const seen = new Set<string>()
  sources.forEach((source, index) => {
    if (seen.has(source.id)) {
      ctx.addIssue({ code: 'custom', path: ['sources', index, 'id'], message: `Duplicate source id "${source.id}"` })
    }
    seen.add(source.id)
  })
  if (!sources.some((source) => source.kind === 'primary')) {
    ctx.addIssue({
      code: 'custom',
      path: ['sources'],
      message: 'Include at least one primary source (a government record, archive or first-hand document)',
    })
  }
}

export const interventionFrontmatterSchema = z
  .object({
    /** Must equal the file name without `.md`. Used in URLs: /country/IR/iran-1953-coup. */
    id: slugSchema,
    title: z.string().min(1).max(120),
    countries: z.array(countryCodeSchema).min(1),
    start: partialDateSchema,
    end: partialDateSchema.optional(),
    types: z.array(interventionTypeSchema).min(1),
    /** One or two plain sentences for map tooltips and list views. No citations here; the body carries them. */
    summary: z.string().min(20).max(400),
    sources: z.array(sourceSchema).min(2, 'Every entry needs at least two sources'),
    videos: z.array(videoSchema).default([]),
    resources: z.array(resourceSchema).default([]),
    /** Ids of other entries to link from this one, e.g. a scandal and the war it grew out of. */
    related: z.array(slugSchema).default([]),
    /** `draft` entries have not had a human fact-check against their sources yet. */
    status: z.enum(['draft', 'reviewed']),
    last_reviewed: isoDateSchema,
  })
  .strict()
  .superRefine((entry, ctx) => {
    if (entry.related.includes(entry.id)) {
      ctx.addIssue({ code: 'custom', path: ['related'], message: 'An entry cannot list itself as related' })
    }
    if (entry.end && dateBound(entry.end, 'latest') < dateBound(entry.start, 'earliest')) {
      ctx.addIssue({ code: 'custom', path: ['end'], message: 'end is before start' })
    }
    checkSourceList(entry.sources, ctx)
  })

export type InterventionFrontmatter = z.infer<typeof interventionFrontmatterSchema>

/** A parsed entry: validated frontmatter plus the Markdown body. */
export interface Intervention extends InterventionFrontmatter {
  body: string
}

/**
 * A multiple choice quiz question, one Markdown file per question in
 * `content/quiz/<id>.md`. The frontmatter holds the question and choices; the
 * body is the explanation shown after the reader answers, and cites `sources`
 * under the same rules as an entry.
 */
export const quizQuestionFrontmatterSchema = z
  .object({
    id: slugSchema,
    question: z.string().min(10).max(300),
    /** Two to six plain-text choices. The app shuffles them each round, so none may depend on its position. */
    choices: z.array(z.string().min(1).max(160)).min(2).max(6),
    /** Zero-based index of the correct choice, in the order written here. */
    answer: z.number().int().min(0),
    /** Countries the answer is about, linked to the map after answering. */
    countries: z.array(countryCodeSchema).default([]),
    /** Ids of intervention entries to link after answering. */
    related: z.array(slugSchema).default([]),
    sources: z.array(sourceSchema).min(2, 'Every question needs at least two sources'),
    status: z.enum(['draft', 'reviewed']),
    last_reviewed: isoDateSchema,
  })
  .strict()
  .superRefine((question, ctx) => {
    if (question.answer >= question.choices.length) {
      ctx.addIssue({ code: 'custom', path: ['answer'], message: `answer must be 0 to ${question.choices.length - 1}` })
    }
    const lower = question.choices.map((choice) => choice.trim().toLowerCase())
    if (new Set(lower).size !== lower.length) {
      ctx.addIssue({ code: 'custom', path: ['choices'], message: 'Choices must all be different' })
    }
    checkSourceList(question.sources, ctx)
  })

export type QuizQuestionFrontmatter = z.infer<typeof quizQuestionFrontmatterSchema>

/** A parsed question: validated frontmatter plus the explanation in Markdown. */
export interface QuizQuestion extends QuizQuestionFrontmatter {
  body: string
}

/**
 * A U.S. military base abroad, one Markdown file per base in `content/bases/<id>.md`. The map's
 * bases layer reads the frontmatter. A body is optional; when present it follows the same citation
 * rules as an entry, except that a source may support only the frontmatter and go uncited.
 *
 * See docs/bases.md for where the list comes from and how locations are chosen.
 */
export const BASE_CATEGORIES = ['persistent', 'other', 'historical'] as const
export type BaseCategory = (typeof BASE_CATEGORIES)[number]

export const baseLocationSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    /** `site`: the base itself. `approximate`: a nearby town, port or airport; say which in `location_note`. */
    precision: z.enum(['site', 'approximate']),
    /** The Wikidata item the coordinates come from (CC0), e.g. `Q608289`. */
    wikidata: z.string().regex(/^Q\d+$/, 'A Wikidata item id such as Q608289'),
  })
  .strict()

export const baseFrontmatterSchema = z
  .object({
    /** Must equal the file name without `.md`. */
    id: slugSchema,
    name: z.string().min(1).max(120),
    other_names: z.array(z.string().min(1)).default([]),
    /** Host country or territory, ISO 3166-1 alpha-2. */
    country: countryCodeSchema,
    /**
     * Active bases use the Congressional Research Service's categories (report R48123):
     * `persistent`, used by the U.S. military for at least 15 years, with some U.S. operational
     * control, and `other`, newer or host-run sites with a lasting U.S. presence or access.
     * `historical`: a base the U.S. military has left. It needs a sourced `closed` date.
     */
    category: z.enum(BASE_CATEGORIES),
    /** Leave out when no source gives the location; then explain in `location_note`. */
    location: baseLocationSchema.optional(),
    location_note: z.string().min(1).max(300).optional(),
    /** For historical bases and the time slider. Leave out when no source gives the date. */
    opened: partialDateSchema.optional(),
    closed: partialDateSchema.optional(),
    /** Ids of intervention entries this base is tied to. */
    related: z.array(slugSchema).default([]),
    sources: z.array(sourceSchema).min(1, 'Every base needs at least one source'),
    status: z.enum(['draft', 'reviewed']),
    last_reviewed: isoDateSchema,
  })
  .strict()
  .superRefine((base, ctx) => {
    if (base.location?.precision !== 'site' && !base.location_note) {
      ctx.addIssue({
        code: 'custom',
        path: ['location_note'],
        message: base.location
          ? 'Say what an approximate location marks (a town, port or airport)'
          : 'Say why the base has no location',
      })
    }
    if (base.category === 'historical' && !base.closed) {
      ctx.addIssue({ code: 'custom', path: ['closed'], message: 'A historical base needs a closed date from a source' })
    }
    if (base.category !== 'historical' && base.closed) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: 'A base with a closed date is historical: set category: historical' })
    }
    if (base.opened && base.closed && dateBound(base.closed, 'latest') < dateBound(base.opened, 'earliest')) {
      ctx.addIssue({ code: 'custom', path: ['closed'], message: 'closed is before opened' })
    }
    const seen = new Set<string>()
    base.sources.forEach((source, index) => {
      if (seen.has(source.id)) {
        ctx.addIssue({ code: 'custom', path: ['sources', index, 'id'], message: `Duplicate source id "${source.id}"` })
      }
      seen.add(source.id)
    })
  })

export type BaseFrontmatter = z.infer<typeof baseFrontmatterSchema>

/** A parsed base: validated frontmatter plus the optional Markdown body. */
export interface MilitaryBase extends BaseFrontmatter {
  body: string
}
