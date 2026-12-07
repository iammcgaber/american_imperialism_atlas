import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { createMemoryHistory } from 'vue-router'
import QuizView from '@/views/QuizView.vue'
import { createAtlasRouter } from '@/router'
import { questionCount } from '@/data/quiz'

// jsdom has no layout, so scrolling is a no-op here.
Element.prototype.scrollIntoView ??= () => {}

async function mountQuiz() {
  const router = createAtlasRouter(createMemoryHistory())
  await router.push('/quiz')
  const wrapper = mount(QuizView, {
    attachTo: document.body,
    global: {
      plugins: [createPinia(), router, PrimeVue],
      components: { Button, Message, ProgressBar, Skeleton, Tag },
    },
  })
  await flushPromises()
  return wrapper
}

const choiceButtons = (wrapper: Awaited<ReturnType<typeof mountQuiz>>) => wrapper.findAll('ul[role=list] button')

describe('QuizView', () => {
  it('moves focus through answer, next question, results and play again', async () => {
    const wrapper = await mountQuiz()

    await choiceButtons(wrapper)[0]!.trigger('click')
    await flushPromises()
    expect(document.activeElement?.textContent).toMatch(/Correct\.|Not quite\./)

    for (let i = 1; i < questionCount; i++) {
      await wrapper.findAll('button').find((b) => b.text() === 'Next question')!.trigger('click')
      await flushPromises()
      expect(document.activeElement?.tagName).toBe('H2')
      expect(document.activeElement?.id).toMatch(/^q-/)
      await choiceButtons(wrapper)[0]!.trigger('click')
      await flushPromises()
    }
    await wrapper.findAll('button').find((b) => b.text() === 'See how you did')!.trigger('click')
    await flushPromises()
    expect(document.activeElement?.textContent).toMatch(/^You answered \d+ of \d+ correctly$/)

    await wrapper.findAll('button').find((b) => b.text() === 'Play again')!.trigger('click')
    await flushPromises()
    expect(document.activeElement?.id).toMatch(/^q-/)
    wrapper.unmount()
  })

  it('does not reward always picking the same letter', async () => {
    // Over a few rounds, the correct answer must not always sit at the same position.
    const positions = new Set<number>()
    for (let round = 0; round < 5; round++) {
      const wrapper = await mountQuiz()
      for (let i = 0; i < questionCount; i++) {
        const buttons = choiceButtons(wrapper)
        await buttons[0]!.trigger('click')
        await flushPromises()
        positions.add(buttons.findIndex((b) => b.classes().includes('border-green-600')))
        const next = wrapper.findAll('button').find((b) => b.text() === 'Next question')
        if (!next) break
        await next.trigger('click')
        await flushPromises()
      }
      wrapper.unmount()
    }
    expect(positions.size).toBeGreaterThan(1)
  })
})
