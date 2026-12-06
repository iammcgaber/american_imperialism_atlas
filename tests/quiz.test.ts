/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkQuestions } from '@/content/validate'
import { renderCitedBody } from '@/data/citations'
import { loadQuestions, questionCount, shuffle } from '@/data/quiz'
import type { Source } from '@/data/types'

const root = join(import.meta.dirname, '..')
const read = (folder: string) =>
  Object.fromEntries(
    readdirSync(join(root, 'content', folder))
      .filter((name) => name.endsWith('.md'))
      .map((name) => [`content/${folder}/${name}`, readFileSync(join(root, 'content', folder, name), 'utf8')]),
  )

describe('quiz content', () => {
  it('passes the question rules, links included', () => {
    const entryIds = Object.keys(read('interventions')).map((file) => file.split('/').pop()!.replace(/\.md$/, ''))
    const { issues } = checkQuestions(read('quiz'), entryIds)
    expect(issues).toEqual([])
  })

  it('loads every question', async () => {
    const questions = await loadQuestions()
    expect(questions).toHaveLength(questionCount)
    expect(questionCount).toBeGreaterThan(0)
    for (const question of questions) {
      expect(question.choices[question.answer]).toBeTypeOf('string')
      expect(question.body.length).toBeGreaterThan(0)
    }
  })
})

describe('shuffle', () => {
  it('returns a permutation without changing the input', () => {
    const input = [1, 2, 3, 4, 5]
    const output = shuffle(input, () => 0)
    expect(input).toEqual([1, 2, 3, 4, 5])
    expect([...output].sort()).toEqual(input)
    expect(output).not.toEqual(input)
  })
})

describe('renderCitedBody', () => {
  const sources = [
    { id: 'alpha', title: 'Alpha' },
    { id: 'beta', title: 'Beta' },
  ] as Source[]

  it('numbers sources in order of first citation and keeps locators', () => {
    const { paragraphs, cited } = renderCitedBody('First *claim* [@beta, p. 4].\n\nSecond [@alpha; @beta].', sources)
    expect(cited.map((item) => [item.n, item.source.id])).toEqual([
      [1, 'beta'],
      [2, 'alpha'],
    ])
    expect(paragraphs[0]).toEqual([
      { kind: 'text', text: 'First claim' },
      { kind: 'cite', refs: [{ n: 1, sourceId: 'beta', locator: 'p. 4' }] },
      { kind: 'text', text: '.' },
    ])
    expect(paragraphs[1]![1]).toEqual({
      kind: 'cite',
      refs: [
        { n: 2, sourceId: 'alpha', locator: undefined },
        { n: 1, sourceId: 'beta', locator: undefined },
      ],
    })
  })

  it('removes comments, including nested openers', () => {
    const { paragraphs } = renderCitedBody('Kept <!-<!-- note -->- note --> text [@alpha].', sources)
    expect(paragraphs[0]![0]).toEqual({ kind: 'text', text: 'Kept text' })
  })

  it('leaves email-like text alone and skips unknown keys', () => {
    const { paragraphs, cited } = renderCitedBody('Write to name@example.org [@nobody].', sources)
    expect(cited).toEqual([])
    expect(paragraphs[0]).toEqual([{ kind: 'text', text: 'Write to name@example.org' }, { kind: 'text', text: '.' }])
  })
})
