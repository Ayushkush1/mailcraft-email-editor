/**
 * Automated accessibility scan (axe-core, WCAG 2.1 A/AA rules) on every step, in both themes.
 * Fails on serious or critical issues. Automated checks catch roughly a third of real issues;
 * keyboard use and screen-reader labels were also checked by hand.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function scan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    // The email itself is the user's content (template colours), not the editor's UI.
    .exclude('.mc-email')
    .exclude('iframe')
    .analyze()
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([])
}

for (const theme of ['light', 'dark'] as const) {
  test(`no serious accessibility issues (${theme})`, async ({ page }) => {
    // Scan the settled screen: with reduced motion, fade-in animations finish instantly.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('[data-block-id]').first()).toBeVisible()
    if (theme === 'dark') await page.getByRole('button', { name: 'Dark mode' }).click()
    await scan(page)
    await page.locator('[data-block-id]').first().click()
    await scan(page)
    await page.getByRole('button', { name: /^Review/ }).click()
    await scan(page)
    await page.getByRole('banner').getByRole('button', { name: 'Export' }).click()
    await scan(page)
  })
}
