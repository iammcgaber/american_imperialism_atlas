import { expect, test } from '@playwright/test'
import { axeProblems, gotoAndWait, PAGES } from './helpers'

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe, ${scheme} mode`, () => {
    test.use({ colorScheme: scheme })

    for (const { name, path, ready } of PAGES) {
      test(`${name} (${path}) has no WCAG A/AA violations`, async ({ page }) => {
        await gotoAndWait(page, path, ready)
        const problems = await axeProblems(page)
        expect(problems, problems.join('\n')).toEqual([])
      })
    }

    test('open country search list has no WCAG A/AA violations', async ({ page }) => {
      await gotoAndWait(page, '/', '.leaflet-overlay-pane svg')
      await page.getByRole('combobox', { name: 'Find a country' }).click()
      await expect(page.getByRole('listbox')).toBeVisible()
      const problems = await axeProblems(page)
      expect(problems, problems.join('\n')).toEqual([])
    })

    test('open phone menu has no WCAG A/AA violations', async ({ page, isMobile }) => {
      test.skip(!isMobile, 'The header menu is only shown on phones')
      await gotoAndWait(page, '/', '.leaflet-overlay-pane svg')
      await page.getByRole('button', { name: 'Menu' }).click()
      await expect(page.getByRole('menu')).toBeVisible()
      const problems = await axeProblems(page)
      expect(problems, problems.join('\n')).toEqual([])
    })
  })
}
