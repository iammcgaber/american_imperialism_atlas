import { expect, test } from '@playwright/test'
import { gotoAndWait, watchForErrors } from './helpers'

const MAP = '.leaflet-overlay-pane svg'

test('the bases layer turns on from the map key and stays on across countries', async ({ page, isMobile }) => {
  const errors = await watchForErrors(page)
  await gotoAndWait(page, '/', MAP)
  if (isMobile) await page.getByRole('button', { name: 'Map key' }).click()
  await page.getByRole('switch', { name: 'U.S. military bases' }).click()
  await expect(page).toHaveURL(/\?layers=bases$/)
  await expect(page.locator('.atlas-base-cluster, .leaflet-marker-icon.atlas-base').first()).toBeVisible()
  await expect(page.getByText(/128 active bases listed by the/)).toBeVisible()

  await page.getByRole('combobox', { name: 'Find a country' }).click()
  await page.keyboard.type('Kuwait')
  await page.getByRole('option', { name: /^Kuwait\b/ }).click()
  await expect(page).toHaveURL(/\/country\/KW\?layers=bases$/)
  expect(errors).toEqual([])
})

test('a base opens from the country panel and closes with Escape', async ({ page }) => {
  await gotoAndWait(page, '/country/HN', 'role=heading[name="Honduras"]')
  await page.getByRole('button', { name: 'Show on map: Soto Cano Air Base' }).click()
  await expect(page).toHaveURL(/layers=bases/)
  await expect(page).toHaveURL(/point=bases(:|%3A)soto-cano-air-base/)
  const heading = page.getByRole('heading', { name: 'Soto Cano Air Base' })
  await expect(heading).toBeFocused()
  // On phones the country panel covers the map, so it has to close for the base to show.
  await expect(heading).toBeInViewport()
  await expect
    .poll(() =>
      heading.evaluate((el) => {
        const box = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
      }),
    )
    .toBe(true)
  await expect(page.getByRole('link', { name: 'U.S. Overseas Basing: Background and Issues for Congress' })).toHaveAttribute(
    'href',
    'https://www.congress.gov/crs-product/R48123',
  )
  await page.keyboard.press('Escape')
  await expect(heading).toBeHidden()
  await expect(page).not.toHaveURL(/point=/)
})

test('a base marker opens with the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard, and this marker starts off screen')
  await gotoAndWait(page, '/?layers=bases', '.leaflet-marker-icon.atlas-base')
  const marker = page.getByRole('button', { name: /^U\.S\. Army Garrison Kwajalein Atoll, Marshall Islands/ })
  await marker.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'U.S. Army Garrison Kwajalein Atoll' })).toBeFocused()
})

for (const key of ['Enter', 'Space']) {
  test(`a cluster of bases opens with ${key}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Phones have no keyboard')
    await gotoAndWait(page, '/?layers=bases', '.atlas-base-cluster')
    const markers = page.locator('.leaflet-marker-icon.atlas-base')
    const before = await markers.count()
    await page.getByRole('button', { name: /U\.S\. bases: .*Japan/ }).first().focus()
    await page.keyboard.press(key)
    await expect.poll(() => markers.count()).toBeGreaterThan(before)
  })
}

test('a historical base is listed and labelled as historical', async ({ page }) => {
  await gotoAndWait(page, '/country/MA', 'role=heading[name="Morocco"]')
  await expect(page.getByText(/5 historical bases/)).toBeVisible()
  await page.getByRole('button', { name: 'Show on map: Sidi Slimane Air Base' }).click()
  await expect(page).toHaveURL(/point=bases(:|%3A)sidi-slimane-air-base/)
  await expect(page.getByRole('heading', { name: 'Sidi Slimane Air Base' })).toBeVisible()
  await expect(page.getByText('Historical U.S. military base')).toBeVisible()
  await expect(page.locator('.leaflet-marker-icon.atlas-base--historical').first()).toBeVisible()
})

test('a zoomed-out group of bases says how many are historical', async ({ page }) => {
  await gotoAndWait(page, '/?layers=bases', '.atlas-base-cluster')
  const group = page.locator('.atlas-base-cluster--mixed, .atlas-base-cluster--historical').first()
  await expect(group).toBeVisible()
  await expect(page.getByRole('button', { name: /U\.S\. bases.*5 historical.*Morocco \(5\)/ })).toHaveCount(1)
})
