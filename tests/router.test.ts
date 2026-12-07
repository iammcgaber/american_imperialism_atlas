import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAtlasRouter } from '@/router'
import type { InterventionIndexEntry } from '@/data/types'

const index: InterventionIndexEntry[] = [
  { id: 'iran-1953-coup', title: 'Iran', countries: ['IR'], start: '1953-08', types: [] },
  { id: 'guatemala-1954-coup', title: 'Guatemala', countries: ['GT'], start: '1954-06', types: [] },
  { id: 'shared-event', title: 'Shared', countries: ['IR', 'GB'], start: '1941', types: [] },
]

function setup() {
  const router = createAtlasRouter(createMemoryHistory(), index)
  const go = async (path: string) => {
    await router.push(path)
    return router.currentRoute.value
  }
  return { router, go }
}

describe('router', () => {
  it('opens a country by its alpha-2 code', async () => {
    const route = await setup().go('/country/IR')
    expect(route.name).toBe('country')
    expect(route.params.code).toBe('IR')
  })

  it('opens an event that belongs to the country, including shared events', async () => {
    const { go } = setup()
    expect((await go('/country/GT/guatemala-1954-coup')).name).toBe('event')
    expect((await go('/country/GB/shared-event')).name).toBe('event')
  })

  it('serves the quiz', async () => {
    expect((await setup().go('/quiz')).name).toBe('quiz')
  })

  it('makes lowercase codes canonical', async () => {
    const route = await setup().go('/country/gt/guatemala-1954-coup')
    expect(route.fullPath).toBe('/country/GT/guatemala-1954-coup')
  })

  it('sends unknown countries and malformed codes to not-found, keeping the URL', async () => {
    const { go } = setup()
    for (const path of ['/country/QQ', '/country/IRAN', '/country/1', '/country/SU']) {
      const route = await go(path)
      expect(route.name, path).toBe('not-found')
      expect(route.path).toBe(path)
    }
    expect((await go('/country/XK')).name).toBe('country')
  })

  it('sends missing events and events from another country to not-found', async () => {
    const { go } = setup()
    expect((await go('/country/IR/nonexistent')).name).toBe('not-found')
    expect((await go('/country/GT/iran-1953-coup')).name).toBe('not-found')
  })

  it('validates every navigation on the same router, not just the first', async () => {
    const { go } = setup()
    expect((await go('/country/IR')).name).toBe('country')
    expect((await go('/country/gt')).fullPath).toBe('/country/GT')
    expect((await go('/country/IRAN')).name).toBe('not-found')
    expect((await go('/country/IR/iran-1953-coup')).name).toBe('event')
    expect((await go('/country/IR/guatemala-1954-coup')).name).toBe('not-found')
    expect((await go('/country/ir/shared-event')).fullPath).toBe('/country/IR/shared-event')
  })

  it('validates URLs reached through browser history (back/forward)', async () => {
    const history = createMemoryHistory()
    const router = createAtlasRouter(history, index)
    await router.push('/country/IR')
    // An entry the router never validated, e.g. typed by hand in an earlier visit.
    history.push('/country/QQ')
    history.go(-1, false)
    history.go(1)
    await new Promise((resolve) => setTimeout(resolve))
    expect(router.currentRoute.value.path).toBe('/country/QQ')
    expect(router.currentRoute.value.name).toBe('not-found')
  })

  it('unknown paths are not-found', async () => {
    expect((await setup().go('/nope')).name).toBe('not-found')
  })

  it('gives fixed pages their own document title', async () => {
    const { go } = setup()
    await go('/about')
    expect(document.title).toBe('About · Atlas of American Imperialism')
    await go('/quiz')
    expect(document.title).toBe('Quiz · Atlas of American Imperialism')
    await go('/country/ZZ')
    expect(document.title).toBe('Page not found · Atlas of American Imperialism')
  })

  it('leaves the title alone when a fixed-page navigation is cancelled', async () => {
    const { router } = setup()
    await router.push('/')
    document.title = 'Iran · Atlas of American Imperialism'
    // Start loading the lazy About page, then go to a country before it resolves.
    const about = router.push('/about')
    await router.push('/country/IR')
    await about
    expect(router.currentRoute.value.name).toBe('country')
    expect(document.title).toBe('Iran · Atlas of American Imperialism')
  })
})
