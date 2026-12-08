/**
 * App-facing content types, inferred from the Zod schema in src/content/schema.ts.
 * Only types are imported here, so Zod never reaches the client bundle.
 * The loader in ./content.ts is the only place that touches raw content.
 */
import type { BaseCategory, Intervention, MilitaryBase, QuizQuestion, Resource, Source, Video } from '@/content/schema'

export type { BaseCategory, MilitaryBase, QuizQuestion, Resource, Source, Video }

/** "YYYY", "YYYY-MM" or "YYYY-MM-DD". */
export type PartialDate = string

/** The fields the build-time index (`virtual:atlas-index`) carries for every entry. */
export type InterventionIndexEntry = Pick<Intervention, 'id' | 'title' | 'countries' | 'types'> & {
  start: PartialDate
  end?: PartialDate
}

/** A full entry: frontmatter plus the Markdown body (citations not yet resolved). */
export type InterventionDocument = Intervention
