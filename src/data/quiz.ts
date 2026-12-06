import type { QuizQuestion } from './types'

// Bundled into the quiz page's own chunk (only QuizView imports this module),
// so the questions load in one request when the quiz opens, never with the map.
const modules = import.meta.glob<QuizQuestion>('/content/quiz/*.md', { import: 'default', eager: true })

/** Number of questions available. */
export const questionCount = Object.keys(modules).length

function normalize(question: QuizQuestion): QuizQuestion {
  return {
    ...question,
    countries: (question.countries ?? []).map((code) => code.toUpperCase()),
    related: question.related ?? [],
  }
}

export async function loadQuestions(): Promise<QuizQuestion[]> {
  return Object.values(modules).map(normalize).sort((a, b) => a.id.localeCompare(b.id))
}

/** Fisher-Yates shuffle into a new array. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/**
 * A copy of the question with its choices in a random order and `answer`
 * pointing at the same choice, so the correct answer's position can't be learned.
 */
export function shuffleChoices(question: QuizQuestion, random: () => number = Math.random): QuizQuestion {
  const order = shuffle(
    question.choices.map((_, index) => index),
    random,
  )
  return { ...question, choices: order.map((index) => question.choices[index]!), answer: order.indexOf(question.answer) }
}
