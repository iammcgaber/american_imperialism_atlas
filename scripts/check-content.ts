/**
 * Validates every intervention entry in content/interventions, every quiz
 * question in content/quiz and every base in content/bases against the schema
 * and the citation rules. Exits non-zero on any problem so CI and pre-merge
 * checks fail.
 *
 *   pnpm content:check
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { checkBases, checkEntries, checkQuestions } from '../src/content/validate.ts'

const root = process.cwd()

function readMarkdown(folder: string): Record<string, string> {
  const dir = join(root, 'content', folder)
  const files: Record<string, string> = {}
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.md')) continue
    const path = join(dir, name)
    files[relative(root, path)] = readFileSync(path, 'utf8')
  }
  return files
}

const entryFiles = readMarkdown('interventions')
const { entries, issues: entryIssues } = checkEntries(entryFiles)
const entryIds = Object.keys(entryFiles).map((file) => file.split(/[\\/]/).pop()!.replace(/\.md$/, ''))

const questionFiles = readMarkdown('quiz')
const { questions, issues: questionIssues } = checkQuestions(questionFiles, entryIds)

const baseFiles = readMarkdown('bases')
const { bases, issues: baseIssues } = checkBases(baseFiles, entryIds)

const issues = [...entryIssues, ...questionIssues, ...baseIssues]
for (const issue of issues) console.error(`✗ ${issue.file}: ${issue.message}`)

const sources = entries.reduce((total, entry) => total + entry.sources.length, 0)
const drafts = entries.filter((entry) => entry.status === 'draft').length
console.log(
  `${Object.keys(entryFiles).length} entries checked, ${entries.length} valid, ${sources} sources, ${drafts} awaiting human review.`,
)
const questionDrafts = questions.filter((question) => question.status === 'draft').length
console.log(
  `${Object.keys(questionFiles).length} quiz questions checked, ${questions.length} valid, ${questionDrafts} awaiting human review.`,
)
const unmapped = bases.filter((base) => !base.location).length
const approximate = bases.filter((base) => base.location?.precision === 'approximate').length
console.log(
  `${Object.keys(baseFiles).length} bases checked, ${bases.length} valid, ${approximate} placed approximately, ${unmapped} without a location.`,
)
if (issues.length > 0) {
  console.error(`${issues.length} problem(s) found. See CONTRIBUTING.md for the rules.`)
  process.exit(1)
}
