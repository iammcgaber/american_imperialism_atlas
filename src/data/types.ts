/**
 * Placeholder content types for the app shell.
 * The content schema (Zod) from the content standards work replaces these; keep the loader
 * in ./content.ts as the only place that touches raw content.
 */

/** "YYYY", "YYYY-MM" or "YYYY-MM-DD". */
export type PartialDate = string

export interface InterventionIndexEntry {
  id: string
  title: string
  /** ISO 3166-1 alpha-2 codes. An intervention can span several countries. */
  countries: string[]
  start: PartialDate
  end?: PartialDate
  types: string[]
}

export interface Source {
  id: string
  type?: string
  title: string
  authors?: string[]
  publisher?: string
  year?: number | string
  url?: string
  accessed?: string
  archived_url?: string
}

export interface LinkedResource {
  title: string
  url: string
}

export interface InterventionDocument extends InterventionIndexEntry {
  summary: string
  sources: Source[]
  videos?: LinkedResource[]
  resources?: LinkedResource[]
  status?: string
  /** Markdown body, citations not yet resolved. */
  body: string
}
