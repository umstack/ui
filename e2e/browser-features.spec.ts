import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/#browser-features')
})

test('reports live browser support status for all 10 features (685-694)', async ({ page }) => {
  const items = page.locator('[data-feature-summary]')
  await expect(items).toHaveCount(10)
  for (let i = 0; i < 10; i++) {
    const mode = await items.nth(i).locator('.bf-pill').getAttribute('data-mode')
    expect(['native', 'fallback']).toContain(mode)
  }
})

test('685 (@scope): outer card radius does not leak into nested card header', async ({ page }) => {
  const section = page.locator('#bf-section-685')
  const innerHeader = section.locator('.card .card > .card-header')
  const radius = await innerHeader.evaluate(el => getComputedStyle(el).borderStartStartRadius)
  expect(parseFloat(radius)).toBeGreaterThan(0)
})

test('686 (container style queries): parent tokens style descendant chips without local attributes', async ({ page }) => {
  const section = page.locator('#bf-section-686')
  const inheritedChip = section.locator('.chip').first()
  const beforeBg = await inheritedChip.evaluate(el => getComputedStyle(el).backgroundColor)
  await section.getByLabel('Parent color').selectOption('danger')
  const afterBg = await inheritedChip.evaluate(el => getComputedStyle(el).backgroundColor)
  expect(afterBg).not.toBe(beforeBg)
})

test('687 (custom highlights): highlights matches natively or via fallback toggle', async ({ page }) => {
  const section = page.locator('#bf-section-687')
  const input = section.locator('#bf-hl-input')
  await input.fill('browsers')
  await expect(section.locator('#bf-hl-status')).toContainText('Matches: 1')

  // Switching to forced fallback wraps matches in <mark> and clears cleanly.
  await section.locator('#bf-hl-force').check()
  await expect(section.locator('#bf-hl-passage mark.um-search-mark')).toHaveCount(1)
  await input.fill('')
  await expect(section.locator('#bf-hl-passage mark.um-search-mark')).toHaveCount(0)
})

test('688 (command buttons): opens and closes top-layer modal without custom open script', async ({ page }) => {
  const section = page.locator('#bf-section-688')
  const opener = section.locator('#bf-cmd-open')
  const dialog = section.locator('dialog#bf-command-modal-dialog')

  await opener.click()
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('open', '')

  await dialog.getByRole('button', { name: 'Done' }).click()
  await expect(dialog).toBeHidden()
})

test('689 (:open): rotates disclosure chevron when details opens', async ({ page }) => {
  const details = page.locator('#bf-open-details')
  const icon = details.locator('.accordion-trigger-icon')
  await details.locator('summary').click()
  await expect(details).toHaveAttribute('open', '')
  const rotate = await icon.evaluate(el => getComputedStyle(el).rotate)
  expect(rotate).not.toBe('none')
})

test('690 (ToggleEvent.source): identifies which button opened shared popover and restores focus', async ({ page }) => {
  const section = page.locator('#bf-section-690')
  const gradingBtn = section.locator('#bf-pop-btn-grading')
  const popover = section.locator('#bf-shared-popover')

  await gradingBtn.click()
  await expect(popover).toBeVisible()
  await expect(section.locator('#bf-shared-popover-title')).toContainText('Grading')

  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
  await expect(gradingBtn).toBeFocused()
})

test('694 (View Transition Types): updates forward and back directions across steps', async ({ page }) => {
  const section = page.locator('#bf-section-694')
  await section.locator('#bf-vt-next').click()
  await expect(section.locator('#bf-vt-panel')).toContainText('2. Modules')
  await expect(section.locator('#bf-vt-status')).toContainText('Direction: forward')

  await section.locator('#bf-vt-prev').click()
  await expect(section.locator('#bf-vt-panel')).toContainText('1. Course overview')
  await expect(section.locator('#bf-vt-status')).toContainText('Direction: back')
})
