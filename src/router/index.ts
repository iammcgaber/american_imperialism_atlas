import { createRouter, createWebHistory, type RouteLocationNormalized, type RouteRecordRaw } from 'vue-router'
import AtlasView from '@/views/AtlasView.vue'
import { isCountryCode } from '@/data/countries'

/** Keeps country URLs canonical (/country/IR) and rejects anything that is not an alpha-2 code. */
export function normalizeCountryRoute(to: RouteLocationNormalized) {
  const code = String(to.params.code ?? '')
  if (!isCountryCode(code)) return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } }
  if (code !== code.toUpperCase()) return { ...to, params: { ...to.params, code: code.toUpperCase() } }
  return true
}

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: AtlasView },
  { path: '/country/:code', name: 'country', component: AtlasView, beforeEnter: normalizeCountryRoute },
  {
    path: '/country/:code/:event',
    name: 'event',
    component: AtlasView,
    beforeEnter: normalizeCountryRoute,
  },
  { path: '/quiz', name: 'quiz', component: () => import('@/views/QuizView.vue') },
  { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
]

export function createAtlasRouter(history = createWebHistory(import.meta.env.BASE_URL)) {
  return createRouter({ history, routes })
}
