import { expect, test } from '@playwright/test'
import { gotoAndWait, watchForErrors } from './helpers'

const MAP = '.leaflet-overlay-pane svg'

test('the strikes layer turns on from the map key and filters by year', async ({ page, isMobile }) => {
  const errors = await watchForErrors(page)
  await gotoAndWait(page, '/', MAP)
  if (isMobile) await page.getByRole('button', { name: 'Map key' }).click()
  await page.getByRole('switch', { name: 'U.S. drone and air strikes' }).click()
  await expect(page).toHaveURL(/\?layers=strikes$/)
  await expect(page.locator('.atlas-strike-cluster').first()).toBeVisible()
  const shown = page.getByText(/strikes shown$/)
  const all = Number((await shown.innerText()).replace(/\D/g, ''))
  expect(all).toBeGreaterThan(1000)

  await page.getByRole('combobox', { name: 'From year' }).click()
  await page.getByRole('option', { name: '2017' }).click()
  await expect(shown).not.toHaveText(`${all.toLocaleString('en-US')} strikes shown`)
  expect(errors).toEqual([])
})

test('a strike opens from a shared link, cites its source and closes with Escape', async ({ page }) => {
  await gotoAndWait(page, '/?layers=strikes&point=strikes:SO-20181025-0c1lq15', 'text=Reported U.S. strike')
  await expect(page.getByRole('link', { name: /America's Counterterrorism Wars: Somalia/ })).toHaveAttribute(
    'href',
    'https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-somalia/',
  )
  await page.getByRole('heading', { level: 2, name: /strike,/ }).focus()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Reported U.S. strike')).toBeHidden()
  await expect(page).not.toHaveURL(/point=/)
})
