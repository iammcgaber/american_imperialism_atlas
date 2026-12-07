import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouteLocationRaw,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router'
import AtlasView from '@/views/AtlasView.vue'
import { isCountryCode } from '@/data/countries'
import { interventionIndex } from '@/data/content'
import type { InterventionIndexEntry } from '@/data/types'

export const SITE_TITLE = 'Atlas of American Imperialism'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: AtlasView },
  { path: '/country/:code', name: 'country', component: AtlasView },
  { path: '/country/:code/:event', name: 'event', component: AtlasView },
  { path: '/quiz', name: 'quiz', component: () => import('@/views/QuizView.vue'), meta: { title: 'Quiz' } },
  { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue'), meta: { title: 'About' } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: 'Page not found' },
  },
]

function notFound(to: RouteLocationNormalized): RouteLocationRaw {
  // Keep the address the visitor asked for, but render the 404 page.
  return {
    name: 'not-found',
    params: { pathMatch: to.path.slice(1).split('/') },
    query: to.query,
    hash: to.hash,
  }
}

/**
 * Validates country and event URLs. Runs as a global guard (not per-route `beforeEnter`), so it
 * also runs when only the params change, e.g. /country/IR -> /country/gt or browser back/forward.
 *
 * - Unknown country codes and events that don't exist, or don't belong to that country, are 404s.
 * - Lowercase codes redirect to the canonical upper-case URL.
 */
export function createCountryGuard(index: InterventionIndexEntry[]) {
  const countriesByEvent = new Map(index.map((entry) => [entry.id, entry.countries]))

  return (to: RouteLocationNormalized): true | RouteLocationRaw => {
    if (to.name !== 'country' && to.name !== 'event') return true

    const raw = String(to.params.code ?? '')
    const code = raw.toUpperCase()
    if (!isCountryCode(code)) return notFound(to)

    if (to.name === 'event') {
      const countries = countriesByEvent.get(String(to.params.event ?? ''))
      if (!countries?.includes(code)) return notFound(to)
    }

    if (raw !== code) {
      return { name: to.name, params: { ...to.params, code }, query: to.query, hash: to.hash, replace: true }
    }
    return true
  }
}

export function createAtlasRouter(
  history: RouterHistory = createWebHistory(import.meta.env.BASE_URL),
  index: InterventionIndexEntry[] = interventionIndex,
) {
  const router = createRouter({ history, routes })
  router.beforeEach(createCountryGuard(index))
  // Pages with a fixed title set it here; the atlas view titles itself after the selected country.
  // Failed or cancelled navigations are skipped, so a slow fixed page can't retitle the page shown.
  router.afterEach((to, _from, failure) => {
    if (!failure && typeof to.meta.title === 'string') document.title = `${to.meta.title} · ${SITE_TITLE}`
  })
  return router
}
