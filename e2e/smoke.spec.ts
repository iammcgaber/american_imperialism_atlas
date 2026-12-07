import { expect, test } from '@playwright/test'
import { gotoAndWait, PAGES, watchForErrors } from './helpers'

for (const { name, path, ready } of PAGES) {
  test(`${name} (${path}) loads without errors or CSP violations`, async ({ page }) => {
    const errors = await watchForErrors(page)
    await gotoAndWait(page, path, ready)
    expect(errors).toEqual([])
  })
}

test('the map draws the world', async ({ page }) => {
  await gotoAndWait(page, '/', '.leaflet-overlay-pane svg')
  expect(await page.locator('.leaflet-overlay-pane path.leaflet-interactive').count()).toBeGreaterThan(150)
})

test('searching for a country opens its timeline', async ({ page }) => {
  await gotoAndWait(page, '/', '.leaflet-overlay-pane svg')
  await page.getByRole('combobox', { name: 'Find a country' }).click()
  await page.keyboard.type('Iran')
  await page.getByRole('option', { name: /^Iran\b/ }).click()
  await expect(page).toHaveURL(/\/country\/IR$/)
  await expect(page.getByRole('heading', { name: 'Iran', level: 2 })).toBeVisible()
  await expect(page.locator('article').first()).toBeVisible()
})

test('the About link in an empty country panel opens the About page', async ({ page }) => {
  await gotoAndWait(page, '/country/AS', 'role=heading[name="American Samoa"]')
  await page.getByRole('link', { name: 'About page' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { name: 'About this atlas' })).toBeVisible()
})

test('an event link opens that event in its country', async ({ page }) => {
  await gotoAndWait(page, '/country/GT/guatemala-1954-coup', 'role=heading[name="Guatemala"]')
  await expect(page.locator('#event-guatemala-1954-coup')).toBeVisible()
})

test('lowercase country codes redirect to the canonical address', async ({ page }) => {
  await page.goto('/country/ir')
  await expect(page).toHaveURL(/\/country\/IR$/)
})

test('unknown countries and events are 404s', async ({ page }) => {
  for (const path of ['/country/ZZ', '/country/IR/no-such-event', '/country/IR/guatemala-1954-coup']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Page not found' }), path).toBeVisible()
  }
})

test('source links are absolute http(s) and open safely in a new tab', async ({ page }) => {
  await gotoAndWait(page, '/country/IR', 'role=heading[name="Iran"]')
  const links = page.locator('article a[target="_blank"]')
  expect(await links.count()).toBeGreaterThan(0)
  for (const link of await links.all()) {
    expect(await link.getAttribute('href')).toMatch(/^https?:\/\/[^/]/i)
    expect(await link.getAttribute('rel')).toContain('noopener')
  }
})

test('the production build ships a Content-Security-Policy', async ({ page }) => {
  await page.goto('/')
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(policy).toContain("script-src 'self'")
  expect(policy).toContain("object-src 'none'")
})

test('the theme choice survives a reload', async ({ page }) => {
  await gotoAndWait(page, '/about', 'role=heading[name="About this atlas"]')
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('app-dark'))
  const before = await isDark()
  // Desktop has a theme button in the header; phones have it in the header menu.
  const menu = page.getByRole('button', { name: 'Menu' })
  if (await menu.isVisible()) {
    await menu.click()
    await page.getByRole('menuitem', { name: before ? 'Light mode' : 'Dark mode' }).click()
  } else {
    await page.getByRole('button', { name: before ? 'Switch to light mode' : 'Switch to dark mode' }).click()
  }
  expect(await isDark()).toBe(!before)
  await page.reload()
  await expect.poll(isDark).toBe(!before)
})

test('the phone menu opens About', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The header menu is only shown on phones')
  await gotoAndWait(page, '/', '.leaflet-overlay-pane svg')
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'About' }).click()
  await expect(page.getByRole('heading', { name: 'About this atlas' })).toBeVisible()
})
