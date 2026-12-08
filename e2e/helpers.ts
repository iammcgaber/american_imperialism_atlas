import { existsSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** PrimeVue shows its license badge here when no key is set, as in CI and fork PRs. */
export const LICENSE_BADGE = '#p-license-host'

/**
 * Runs axe for WCAG 2.2 A and AA, the level the atlas aims for. Two PrimeVue patterns are left
 * out because axe misreads them, not because they're skipped by choice:
 * - The Drawer's focus-trap sentinels (`firstfocusableelement`/`lastfocusableelement`) are
 *   aria-hidden on purpose and only bounce focus back inside the drawer.
 * - The Select list keeps focus on its search input and marks the active option with
 *   aria-activedescendant, so its scroll container doesn't need to be focusable itself.
 * One WCAG exception is applied: small-country markers on the map may be under 24px
 * (`target-size`), because the "Find a country" search on every page opens the same countries.
 * WCAG 2.5.8 exempts targets with an equivalent control on the page.
 */
export async function axeProblems(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude(LICENSE_BADGE)
    .exclude('[data-pc-section="firstfocusableelement"]')
    .exclude('[data-pc-section="lastfocusableelement"]')
    .analyze()
  return results.violations
    .map((v) => ({ ...v, nodes: v.nodes.filter((n) => !isExempt(v.id, n.html, n.target.join(' '))) }))
    .filter((v) => v.nodes.length > 0)
    .map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).join('\n    ')}`)
}

function isExempt(rule: string, html: string, target: string): boolean {
  if (rule === 'scrollable-region-focusable') return target.includes('p-select-list-container')
  if (rule === 'target-size') return /leaflet-marker-icon/.test(html)
  return false
}

/** Pages worth checking, with something on each that shows it has finished rendering. */
export const PAGES: { name: string; path: string; ready: string }[] = [
  { name: 'map', path: '/', ready: '.leaflet-overlay-pane svg' },
  { name: 'country with entries', path: '/country/IR', ready: 'role=heading[name="Iran"]' },
  { name: 'event', path: '/country/GT/guatemala-1954-coup', ready: 'role=heading[name="Guatemala"]' },
  { name: 'country without entries', path: '/country/NO', ready: 'text=No interventions have been documented' },
  {
    name: 'country with the bases layer and a base open',
    path: '/country/JP?layers=bases&point=bases:kadena-air-base',
    ready: 'role=heading[name="Kadena Air Base"]',
  },
  {
    name: 'map with the strikes layer and a strike open',
    path: '/?layers=strikes&point=strikes:SO-20181025-0c1lq15',
    ready: 'text=Reported U.S. strike',
  },
  { name: 'about', path: '/about', ready: 'role=heading[name="About this atlas"]' },
  { name: 'not found', path: '/no-such-page', ready: 'role=heading[name="Page not found"]' },
]

// The quiz page is checked as soon as it exists in the app.
if (existsSync(new URL('../src/views/QuizView.vue', import.meta.url))) {
  PAGES.push({ name: 'quiz', path: '/quiz', ready: 'role=heading[name="Quiz"]' })
}

/**
 * Collects console errors, uncaught exceptions and Content-Security-Policy violations, so a test
 * can assert the page ran cleanly. The PrimeUI license notice is expected without a key.
 */
export async function watchForErrors(page: Page): Promise<string[]> {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`uncaught: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/PrimeUI/.test(message.text())) errors.push(message.text())
  })
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  return errors
}

export async function gotoAndWait(page: Page, path: string, ready: string) {
  await page.goto(path)
  await expect(page.locator(ready).first()).toBeVisible()
  // Let the drawer's open animation and the map's first paint settle before scanning.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(400)
}
