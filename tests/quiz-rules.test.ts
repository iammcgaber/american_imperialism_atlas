import { describe, expect, it } from 'vitest'
import { checkQuestions, parseQuestion } from '@/content/validate'

const source = (id: string, kind = 'primary') => `  - id: ${id}
    type: government-document
    kind: ${kind}
    title: A record
    publisher: An archive
    url: https://example.org/${id}
    accessed: 2026-12-06`

function question({
  id = 'test-question',
  choices = ['Laos', 'Vietnam', 'Cambodia'],
  answer = 0,
  sources = [source('alpha'), source('beta', 'secondary')],
  body = 'Because of this [@alpha]. And that [@beta, p. 4].',
  extra = '',
} = {}) {
  return `---
id: ${id}
question: Which country is the answer here?
choices:
${choices.map((choice) => `  - ${choice}`).join('\n')}
answer: ${answer}
sources:
${sources.join('\n')}
status: draft
last_reviewed: 2026-12-06
${extra}---

${body}
`
}

const messages = (raw: string, file = 'content/quiz/test-question.md') => {
  const result = parseQuestion(raw, file)
  return result.ok ? [] : result.issues.map((issue) => issue.message)
}

describe('parseQuestion', () => {
  it('accepts a well-formed question and defaults the links', () => {
    const result = parseQuestion(question(), 'content/quiz/test-question.md')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.question.countries).toEqual([])
      expect(result.question.related).toEqual([])
      expect(result.question.choices[result.question.answer]).toBe('Laos')
    }
  })

  it('rejects an answer index outside the choices', () => {
    expect(messages(question({ answer: 3 }))).toContain('answer: answer must be 0 to 2')
  })

  it('rejects duplicate choices and a single choice', () => {
    expect(messages(question({ choices: ['Laos', 'laos'] }))).toContain('choices: Choices must all be different')
    expect(messages(question({ choices: ['Laos'] })).some((m) => m.startsWith('choices:'))).toBe(true)
  })

  it('applies the citation rules to the explanation', () => {
    expect(messages(question({ body: 'An uncited claim.\n\nA cited one [@alpha; @beta].' }))).toContain(
      'Uncited claim: "An uncited claim."',
    )
    expect(messages(question({ body: 'Claim [@alpha] [@gamma].' }))).toEqual(
      expect.arrayContaining(['Citation [@gamma] has no matching entry in sources', 'Source "beta" is listed but never cited in the body']),
    )
  })

  it('requires two sources, one of them primary', () => {
    expect(messages(question({ sources: [source('alpha')], body: 'Claim [@alpha].' }))).toContain(
      'sources: Every question needs at least two sources',
    )
    expect(
      messages(question({ sources: [source('alpha', 'secondary'), source('beta', 'secondary')] })).some((m) =>
        m.includes('primary source'),
      ),
    ).toBe(true)
  })

  it('requires the id to match the file name', () => {
    expect(messages(question(), 'content/quiz/other-name.md')).toContain(
      'id "test-question" must match the file name "other-name.md"',
    )
  })
})

describe('checkQuestions', () => {
  it('rejects links to entries that do not exist', () => {
    const files = { 'content/quiz/test-question.md': question({ extra: 'related: [iran-1953-coup, nowhere-2000]\n' }) }
    const { questions, issues } = checkQuestions(files, ['iran-1953-coup'])
    expect(questions).toEqual([])
    expect(issues.map((issue) => issue.message)).toEqual(['related: no entry "nowhere-2000" in content/interventions'])
  })
})

describe('citation syntax', () => {
  it('accepts prefixes and suppressed authors, and counts every key', () => {
    expect(messages(question({ body: 'A claim [see @alpha; also @beta, p. 4].' }))).toEqual([])
    expect(messages(question({ body: 'A claim [-@alpha; @beta].' }))).toEqual([])
  })

  it('rejects bracketed text it cannot render instead of passing it', () => {
    for (const group of ['[@alpha and @beta]', '[@alpha, p. 4 @beta]']) {
      const found = messages(question({ body: `A claim ${group}. Cited [@alpha; @beta].` }))
      expect(found.some((m) => m.startsWith('Unsupported citation syntax')), group).toBe(true)
    }
  })
})
