<template>
  <div class="h-full overflow-y-auto">
    <div class="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <header>
        <h1 class="text-3xl font-bold">Quiz</h1>
        <p class="mt-2 text-muted-color">
          Questions about U.S. interventions abroad, each answered with its sources. Nothing is saved: your answers
          stay on this page and are gone when you leave it.
        </p>
      </header>

      <div v-if="state === 'loading'" class="mt-8" aria-busy="true">
        <Skeleton height="18rem" />
      </div>

      <Message v-else-if="state === 'error'" severity="error" class="mt-8">
        Could not load the quiz. Try reloading the page.
      </Message>

      <section v-else-if="finished" class="mt-8 rounded-lg border border-surface-200 p-6 text-center dark:border-surface-700">
        <h2 ref="summary" tabindex="-1" class="rounded-sm text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">You answered {{ correctCount }} of {{ order.length }} correctly</h2>
        <p class="mt-2 text-muted-color">Play again for a new order, or explore the countries on the map.</p>
        <div class="mt-6 flex flex-wrap justify-center gap-2">
          <Button label="Play again" icon="pi pi-refresh" @click="restart" />
          <RouterLink v-slot="{ navigate }" :to="{ name: 'home' }" custom>
            <Button label="Back to the map" severity="secondary" outlined @click="navigate" />
          </RouterLink>
        </div>
      </section>

      <section v-else-if="current" class="mt-8" :aria-labelledby="`q-${current.id}`">
        <div class="flex items-center justify-between gap-4 text-sm text-muted-color">
          <span>Question {{ position + 1 }} of {{ order.length }}</span>
          <Tag v-if="current.status === 'draft'" value="Draft" severity="warn" title="Not yet checked against its sources by a reviewer" />
        </div>
        <ProgressBar aria-label="Quiz progress" :value="((position + (answered ? 1 : 0)) / order.length) * 100" :show-value="false" class="mt-2 h-1.5!" />

        <h2 :id="`q-${current.id}`" ref="heading" tabindex="-1" class="mt-6 rounded-sm text-xl font-semibold leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {{ current.question }}
        </h2>

        <ul class="mt-5 flex flex-col gap-2" role="list">
          <li v-for="(choice, index) in current.choices" :key="choice">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors"
              :class="choiceClass(index)"
              :disabled="answered"
              :aria-pressed="picked === index"
              @click="pick(index)"
            >
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold"
                aria-hidden="true"
              >
                <i v-if="answered && index === current.answer" class="pi pi-check text-xs" />
                <i v-else-if="answered && index === picked" class="pi pi-times text-xs" />
                <template v-else>{{ letters[index] }}</template>
              </span>
              <span>{{ choice }}</span>
            </button>
          </li>
        </ul>

        <div v-if="answered" ref="result" class="mt-6 scroll-mt-4">
          <!-- Focus lands here after an answer, since the button that was pressed is now disabled. -->
          <div ref="feedback" tabindex="-1" class="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Message :severity="picked === current.answer ? 'success' : 'warn'" :closable="false">
              <template v-if="picked === current.answer">Correct.</template>
              <template v-else>Not quite. The answer is “{{ current.choices[current.answer] }}.”</template>
            </Message>
          </div>

          <CitedExplanation class="mt-4" :body="current.body" :sources="current.sources" :id-prefix="current.id" />

          <section v-if="links.length" class="mt-4">
            <h3 class="text-sm font-semibold">On the map</h3>
            <div class="mt-2 flex flex-wrap gap-2">
              <RouterLink
                v-for="link in links"
                :key="link.key"
                :to="link.to"
                class="inline-flex items-center gap-1.5 rounded-full border border-surface-300 px-3 py-1 text-sm hover:border-primary hover:text-primary dark:border-surface-600"
              >
                <i :class="link.icon" class="text-xs" aria-hidden="true" />
                {{ link.label }}
              </RouterLink>
            </div>
          </section>

          <div class="mt-6 flex justify-end">
            <Button
              :label="position + 1 < order.length ? 'Next question' : 'See how you did'"
              icon="pi pi-arrow-right"
              icon-pos="right"
              @click="next"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import CitedExplanation from '@/components/CitedExplanation.vue'
import { interventionIndex } from '@/data/content'
import { countryName } from '@/data/countries'
import { loadQuestions, shuffle, shuffleChoices } from '@/data/quiz'
import type { QuizQuestion } from '@/data/types'

const letters = 'ABCDEF'

const state = ref<'loading' | 'ready' | 'error'>('loading')
const questions = ref<QuizQuestion[]>([])
/** This round's questions, in a fresh order with their choices shuffled. Nothing here outlives the page. */
const order = ref<QuizQuestion[]>([])
const position = ref(0)
const picked = ref<number | null>(null)
const correctCount = ref(0)
const finished = ref(false)
const heading = useTemplateRef<HTMLElement>('heading')
const result = useTemplateRef<HTMLElement>('result')
const feedback = useTemplateRef<HTMLElement>('feedback')
const summary = useTemplateRef<HTMLElement>('summary')

const current = computed(() => order.value[position.value])
const answered = computed(() => picked.value !== null)

const links = computed(() => {
  const question = current.value
  if (!question) return []
  const result: Array<{ key: string; label: string; icon: string; to: RouteLocationRaw }> = []
  for (const id of question.related) {
    const entry = interventionIndex.find((item) => item.id === id)
    if (!entry?.countries[0]) continue
    result.push({
      key: `event-${id}`,
      label: entry.title,
      icon: 'pi pi-book',
      to: { name: 'event', params: { code: entry.countries[0], event: id } },
    })
  }
  const linkedCountries = new Set(
    question.related.flatMap((id) => interventionIndex.find((item) => item.id === id)?.countries ?? []),
  )
  for (const code of question.countries) {
    if (linkedCountries.has(code)) continue
    result.push({ key: `country-${code}`, label: countryName(code), icon: 'pi pi-map-marker', to: { name: 'country', params: { code } } })
  }
  return result
})

function choiceClass(index: number): string {
  const question = current.value!
  if (!answered.value) {
    return 'border-surface-200 hover:border-primary hover:bg-primary-50 dark:border-surface-700 dark:hover:bg-primary-950/40 cursor-pointer'
  }
  if (index === question.answer) return 'border-green-600 bg-green-50 dark:bg-green-950/40'
  if (index === picked.value) return 'border-red-600 bg-red-50 dark:bg-red-950/40'
  return 'border-surface-200 opacity-60 dark:border-surface-700'
}

function pick(index: number) {
  if (answered.value || !current.value) return
  picked.value = index
  if (index === current.value.answer) correctCount.value++
  void revealResult()
}

/**
 * The pressed button is now disabled, so move focus to the feedback (keyboard
 * and screen reader users keep their place), and bring the explanation into
 * view, which on small screens renders below the fold. The scroll is instant
 * when the reader prefers reduced motion.
 */
async function revealResult() {
  await nextTick()
  feedback.value?.focus({ preventScroll: true })
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  result.value?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

async function next() {
  if (position.value + 1 >= order.value.length) {
    finished.value = true
    await nextTick()
    summary.value?.focus()
    return
  }
  position.value++
  picked.value = null
  await nextTick()
  heading.value?.focus()
}

function newRound() {
  order.value = shuffle(questions.value).map((question) => shuffleChoices(question))
  position.value = 0
  picked.value = null
  correctCount.value = 0
  finished.value = false
}

async function restart() {
  newRound()
  await nextTick()
  heading.value?.focus()
}

onMounted(async () => {
  try {
    questions.value = await loadQuestions()
    newRound()
    state.value = 'ready'
  } catch (error) {
    console.error(error)
    state.value = 'error'
  }
})
</script>
