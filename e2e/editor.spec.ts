/**
 * The seven flows the assignment asks to demonstrate, as automated tests.
 * Each test starts with a fresh browser profile (empty localStorage), so it begins from the
 * supplied sample templates.
 */
import { expect, test, type Locator, type Page } from '@playwright/test'

const blocks = (page: Page) => page.locator('[data-block-id]')
const sheet = (page: Page) => page.locator('.mc-email')

/** Pointer drag with intermediate moves, which dnd-kit needs to recognise a drag. */
async function drag(page: Page, from: Locator, to: Locator, where: 'top' | 'bottom') {
  const a = (await from.boundingBox())!
  const b = (await to.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 4 })
  const y = where === 'top' ? b.y + 4 : b.y + b.height - 4
  await page.mouse.move(b.x + b.width / 2, y, { steps: 15 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(blocks(page).first()).toBeVisible()
})

test('1. loads an existing template from the supplied JSON', async ({ page }) => {
  await expect(page.getByRole('banner')).toContainText('Monthly Newsletter')
  await page.locator('header button[aria-haspopup="listbox"]').click()
  await expect(page.getByRole('listbox', { name: 'Templates' }).getByRole('option')).toHaveCount(10)
  await page.getByLabel('Find a template').fill('limited')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('banner')).toContainText('Limited Time Offer')
  await expect(sheet(page)).toContainText('Flash Sale: 50% Off!')
})

test('2. creates a template from scratch', async ({ page }) => {
  await page.locator('header button[aria-haspopup="listbox"]').click()
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('radio', { name: /Blank page/ }).click()
  await page.getByLabel('Name').fill('Spring launch')
  await page.getByLabel('Tags').fill('launch, spring')
  await page.getByRole('button', { name: 'Create template' }).click()
  await expect(page.getByRole('banner')).toContainText('Spring launch')
  await expect(sheet(page)).toContainText('A blank page')
  await page.getByRole('button', { name: 'Add a headline' }).click()
  await expect(blocks(page)).toHaveCount(1)
})

test('3. adds and reorders blocks by drag and drop', async ({ page }) => {
  const before = await blocks(page).count()
  await drag(
    page,
    page.getByRole('button', { name: /^Add Button/ }),
    blocks(page).first(),
    'bottom',
  )
  await expect(blocks(page)).toHaveCount(before + 1)
  await expect(blocks(page).nth(1)).toHaveAttribute('aria-label', /^Button/)

  // Reorder: drag the first block (header) below the third.
  const firstId = await blocks(page).first().getAttribute('data-block-id')
  await drag(page, blocks(page).first(), blocks(page).nth(2), 'bottom')
  await expect(blocks(page).first()).not.toHaveAttribute('data-block-id', firstId!)

  // Click-to-add via the "+" between blocks, then duplicate and remove with undo.
  await blocks(page)
    .nth(1)
    .hover({ position: { x: 20, y: 2 } })
  const plus = page.getByRole('button', { name: 'Insert a block at position 2' })
  await plus.hover()
  await plus.click()
  await page.getByRole('menuitem', { name: 'Divider' }).click()
  await expect(blocks(page)).toHaveCount(before + 2)
  await page.keyboard.press('Control+d')
  await expect(blocks(page)).toHaveCount(before + 3)
  await page.keyboard.press('Delete')
  await expect(blocks(page)).toHaveCount(before + 2)
  await page.getByRole('button', { name: 'Undo' }).last().click()
  await expect(blocks(page)).toHaveCount(before + 3)
})

test('4. edits a block in the panel and inline', async ({ page }) => {
  await blocks(page).filter({ hasText: 'Read More' }).click()
  await page.getByLabel('Button text', { exact: true }).fill('Read the update')
  await page.getByLabel('Opens this link').fill('https://example.com/december')
  await expect(sheet(page).locator('a.button')).toHaveText('Read the update')

  await page.keyboard.press('Escape')
  await sheet(page).locator('h1').first().locator('span').first().dblclick()
  await page.keyboard.type(' for December')
  await page.keyboard.press('Escape')
  await expect(sheet(page).locator('h1').first()).toHaveText('Your Monthly Updates for December')
})

test('5. edits HTML and CSS in code mode, and the email follows', async ({ page }) => {
  const before = await blocks(page).count()
  await page.getByRole('radio', { name: 'Code' }).click()

  const html = page.locator('section[aria-label="Email HTML"] .cm-content')
  await html.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n<p>Written in the code editor')
  await expect(blocks(page)).toHaveCount(before + 1)
  await expect(sheet(page)).toContainText('Written in the code editor')

  const css = page.locator('section[aria-label="Template CSS"] .cm-content')
  await css.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\nh1 { color: rgb(81, 70, 229); }')
  await expect(sheet(page).locator('h1').first()).toHaveCSS('color', 'rgb(81, 70, 229)')

  // Visual controls read the same CSS the code editor wrote.
  await page.getByRole('radio', { name: 'Visual' }).click()
  await page.locator('body').press('Escape')
  await expect(page.getByLabel('Headlines colour')).toHaveValue('#5146e5')
})

test('6. the live preview updates with every change', async ({ page }) => {
  await page.getByRole('button', { name: 'Apply the Violet look' }).click()
  await blocks(page).first().click()
  await page.getByLabel('Headline', { exact: true }).fill('Hello {{firstName}}')
  await page.getByRole('button', { name: /^Review/ }).click()
  await page.getByLabel('Preview as').fill('Priya')
  const desktop = page.frameLocator('iframe[title="Desktop preview"]')
  await expect(desktop.locator('h1')).toHaveText('Hello Priya')
  await expect(desktop.locator('a.button')).toHaveCSS('background-color', 'rgb(81, 70, 229)')
  await expect(page.frameLocator('iframe[title="Phone preview"]').locator('h1')).toHaveText(
    'Hello Priya',
  )
})

test('7. exports the edited template as JSON in the original structure', async ({ page }) => {
  await blocks(page).first().click()
  await page.getByLabel('Headline', { exact: true }).fill('Exported headline')
  await page.getByRole('banner').getByRole('button', { name: 'Export' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download this template/ }).click(),
  ])
  expect(download.suggestedFilename()).toBe('monthly-newsletter.json')
  const json = JSON.parse(
    await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString()),
  )
  expect(Array.isArray(json)).toBe(true)
  const [t] = json
  expect(Object.keys(t).slice(0, 4)).toEqual(['_id', 'orgId', 'name', 'description'])
  expect(t.blocks[0]).toEqual({ text: 'Exported headline', type: 'header' })
  expect(t.blocks.find((b: { type: string }) => b.type === 'button').text).toBe(
    'Read More|https://www.example.com/newsletter',
  )
  expect(t.version).toEqual({ $numberLong: '2' })
  expect(t.metadata.ownership.orgId).toBe('org_123456')
  expect(typeof t.styles).toBe('string')
})

test('handles a malformed import file without breaking', async ({ page }) => {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    (async () => {
      await page.locator('header button[aria-haspopup="listbox"]').click()
      await page.getByRole('button', { name: 'Import', exact: true }).click()
    })(),
  ])
  await chooser.setFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ "name": "oops", '),
  })
  await expect(page.getByText('No templates found in that file')).toBeVisible()
  await expect(blocks(page).first()).toBeVisible() // the editor keeps working
})

test('blocks scripts in raw HTML', async ({ page }) => {
  let dialogs = 0
  page.on('dialog', async (d) => {
    dialogs++
    await d.dismiss()
  })
  await blocks(page).last().click()
  await page
    .getByLabel('HTML', { exact: true })
    .fill('<img src=x onerror="alert(1)"><script>alert(2)</script><p>Safe text</p>')
  await expect(page.getByText(/unsafe parts? (is|are) removed/)).toBeVisible()
  await page.getByRole('button', { name: /^Review/ }).click()
  await expect(
    page.frameLocator('iframe[title="Desktop preview"]').getByText('Safe text'),
  ).toBeVisible()
  expect(dialogs).toBe(0)
})

test('formats paragraph text inline (bold, link) and exports it', async ({ page }) => {
  const para = sheet(page).locator('p').first()
  await para.locator('span').first().dblclick()
  await page.keyboard.press('Control+a')
  await page.getByRole('button', { name: 'Bold (⌘B)' }).click()
  await page.keyboard.press('End')
  await page.keyboard.type(' Shop now')
  await page.keyboard.press('Shift+Home')
  await page.getByRole('button', { name: 'Link (select text first)' }).click()
  await page.getByLabel('Link address').fill('https://example.com/shop')
  await page.getByRole('button', { name: 'Add link' }).click()
  await page.keyboard.press('Escape')
  await expect(para.locator('b').first()).toBeVisible()
  await expect(para.locator('a[href="https://example.com/shop"]')).toBeVisible()

  await page.getByRole('banner').getByRole('button', { name: 'Export' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download this template/ }).click(),
  ])
  const json = JSON.parse(
    Buffer.concat(await (await download.createReadStream()).toArray()).toString(),
  )
  const text: string = json[0].blocks.find((b: { type: string }) => b.type === 'paragraph').text
  expect(text).toMatch(/<b>/)
  expect(text).toContain('href="https://example.com/shop"')
})

test('keeps version history and restores an earlier version', async ({ page }) => {
  const before = await blocks(page).count()
  await page.getByRole('button', { name: /^Add Divider/ }).click()
  await expect(blocks(page)).toHaveCount(before + 1)
  await page.keyboard.press('Control+s')
  await page.locator('header button[aria-haspopup="listbox"]').click()
  await page.getByRole('button', { name: 'History', exact: true }).click()
  const versions = page.getByRole('list', { name: 'Versions' }).getByRole('button')
  await expect(versions).toHaveCount(2)
  await expect(versions.first()).toContainText('Version 2')
  await versions.last().click() // the original
  await page.getByRole('button', { name: 'Restore version 1' }).click()
  await expect(blocks(page)).toHaveCount(before)
})

test('exports email-ready HTML with tables and inlined styles', async ({ page }) => {
  await page.getByRole('banner').getByRole('button', { name: 'Export' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download \.html/ }).click(),
  ])
  expect(download.suggestedFilename()).toBe('monthly-newsletter.html')
  const html = Buffer.concat(await (await download.createReadStream()).toArray()).toString()
  expect(html).toContain('<table role="presentation" class="email-bg"')
  expect(html).toMatch(/<a class="button"[^>]*style="[^"]*background/)
  expect(html).not.toContain('data-block')
})
