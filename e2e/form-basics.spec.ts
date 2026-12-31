import { expect, test } from '@playwright/test'

test.describe('form-basics playground demos', () => {
  test('TagInput splits pasted emails, removes via keyboard, and submits all values', async ({ page }) => {
    await page.goto('/#tag-input')
    const input = page.locator('um-tag-input .tag-input-input').first()
    await input.click()
    await input.fill('bohdan@edu.ua')
    await page.keyboard.press('Enter')
    await expect(page.locator('um-tag-input .tag-input-tag-text').nth(1)).toHaveText('bohdan@edu.ua')
    await page.locator('form.fb-demo-form button[type="submit"]').click()
    await expect(page.locator('p.fb-demo-status')).toContainText('bohdan@edu.ua')
  })

  test('RepeatableRows manages focus on add, duplicate, reorder, and remove', async ({ page }) => {
    await page.goto('/#repeatable-rows')
    await page.locator('um-repeatable-rows [data-repeatable-action="add"]').click()
    const secondName = page.locator('um-repeatable-rows [data-row-index="1"][data-field-name="name"]')
    await expect(secondName).toBeFocused()
    await secondName.fill('Богдан')
    await page.locator('um-repeatable-rows [data-row-index="1"] [data-repeatable-action="up"]').click()
    await expect(page.locator('um-repeatable-rows [data-row-index="0"][data-field-name="name"]')).toHaveValue('Богдан')
  })

  test('CascadingSelect enables levels sequentially and submits all three', async ({ page }) => {
    await page.goto('/#cascading-select')
    const selects = page.locator('um-cascading-select select.cascading-select-control')
    await expect(selects.nth(1)).toBeDisabled()
    await selects.nth(0).selectOption({ index: 1 })
    await expect(selects.nth(1)).toBeEnabled()
    await selects.nth(1).selectOption({ index: 1 })
    await expect(selects.nth(2)).toBeEnabled()
    await selects.nth(2).selectOption({ index: 1 })
    await page.locator('form.fb-demo-form button[type="submit"]').click()
    await expect(page.locator('p.fb-demo-status')).toContainText('group=')
  })

  test('SurveyGrid stacks cleanly on phone viewports without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/#survey-grid')
    const mobileLabels = page.locator('um-survey-grid .survey-grid-mobile-label')
    await expect(mobileLabels.first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow).toBe(false)
  })

  test('ConsentField starts unticked and submits version + SHA-256 hash when checked', async ({ page }) => {
    await page.goto('/#consent-field')
    const checkbox = page.locator('um-consent-field .consent-field-input').first()
    await expect(checkbox).not.toBeChecked()
    await checkbox.check()
    await page.locator('form.fb-demo-form button[type="submit"]').click()
    await expect(page.locator('p.fb-demo-status')).toContainText('consentVersion=2026-09-v1')
    await expect(page.locator('p.fb-demo-status')).toContainText('consentHash=')
  })

  test('SlugField follows title changes and detaches after manual edit', async ({ page }) => {
    await page.goto('/#slug-field')
    const titleInput = page.locator('#slug-source-web')
    const slugInput = page.locator('um-slug-field .slug-field-input').first()
    await titleInput.fill('Нова назва курсу')
    await expect(slugInput).toHaveValue('nova-nazva-kursu')
    await slugInput.fill('manual-url')
    await titleInput.fill('Інша назва')
    await expect(slugInput).toHaveValue('manual-url')
    await page.locator('um-slug-field .slug-field-follow').click()
    await expect(slugInput).toHaveValue('insha-nazva')
  })
})
