import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAtlasRouter } from '@/router'

async function resolve(path: string) {
  const router = createAtlasRouter(createMemoryHistory())
  await router.push(path)
  return router.currentRoute.value
}

describe('router', () => {
  it('opens a country by its alpha-2 code', async () => {
    const route = await resolve('/country/IR')
    expect(route.name).toBe('country')
    expect(route.params.code).toBe('IR')
  })

  it('makes lowercase codes canonical', async () => {
    const route = await resolve('/country/gt/guatemala-1954-coup')
    expect(route.fullPath).toBe('/country/GT/guatemala-1954-coup')
    expect(route.params.event).toBe('guatemala-1954-coup')
  })

  it('serves the quiz', async () => {
    expect((await resolve('/quiz')).name).toBe('quiz')
  })

  it('sends invalid codes and unknown paths to not-found', async () => {
    expect((await resolve('/country/IRAN')).name).toBe('not-found')
    expect((await resolve('/nope')).name).toBe('not-found')
  })
})
