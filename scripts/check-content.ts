/**
 * Validates every entry in content/interventions against the schema and the
 * citation rules. Exits non-zero on any problem so CI and pre-merge checks fail.
 *
 *   pnpm content:check
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { checkEntries } from '../src/content/validate.ts'

const root = process.cwd()
const dir = join(root, 'content', 'interventions')
const files: Record<string, string> = {}
for (const name of readdirSync(dir).sort()) {
  if (!name.endsWith('.md')) continue
  const path = join(dir, name)
  files[relative(root, path)] = readFileSync(path, 'utf8')
}

const { entries, issues } = checkEntries(files)
for (const issue of issues) console.error(`✗ ${issue.file}: ${issue.message}`)
const sources = entries.reduce((total, entry) => total + entry.sources.length, 0)
const drafts = entries.filter((entry) => entry.status === 'draft').length
console.log(
  `${Object.keys(files).length} entries checked, ${entries.length} valid, ${sources} sources, ${drafts} awaiting human review.`,
)
if (issues.length > 0) {
  console.error(`${issues.length} problem(s) found. See CONTRIBUTING.md for the rules.`)
  process.exit(1)
}
