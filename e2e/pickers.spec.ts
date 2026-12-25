import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Pickers group browser verification', () => {
  test('MentionField opens top-layer suggestions on @, inserts by keyboard, and submits FormData', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('mention-field')

    const formSection = preview.section('Comment form')
    const textarea = formSection.locator('.mention-field-input')
    await textarea.click()
    await textarea.fill('Ping @ole')

    const popup = formSection.locator('.mention-field-popup')
    await expect(popup).toBeVisible()
    await page.keyboard.press('Enter')

    await expect(textarea).toHaveValue('Ping @olena.koval ')
    await expect(popup).toBeHidden()
    await expect(textarea).toBeFocused()

    await formSection.getByRole('button', { name: 'Submit' }).click()
    await expect(formSection.locator('output')).toContainText('Ping @olena.koval')
  })

  test('FilterBuilder adds nested AND/OR groups, preserves focus, and updates live matches', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('filter-builder')

    const formSection = preview.section('Live course filter')
    await expect(formSection.locator('.filter-builder-rule')).toHaveCount(2)

    await formSection.getByRole('button', { name: 'Match any (OR)' }).click()
    await formSection.getByRole('button', { name: 'Add group' }).click()
    await expect(formSection.locator('.filter-builder-group')).toHaveCount(2)

    const summary = formSection.locator('output[data-summary]')
    await expect(summary).toContainText('OR')
    await formSection.locator('.filter-builder-group .filter-builder-group .filter-builder-input[type="text"]').fill('Algebra')
    await expect(summary).toContainText('Algebra')

    await formSection.getByRole('button', { name: 'Submit' }).click()
    await expect(formSection.locator('output[data-submit]')).toContainText('"combinator":"or"')
  })

  for (const [slug, sectionTitle, query, expectedCode] of [
    ['country-picker', 'Country form', 'poland', 'PL'],
    ['language-picker', 'Language preference form', 'polish', 'pl'],
    ['time-zone-picker', 'Time zone with live local time', 'tokyo', 'Asia/Tokyo'],
    ['currency-picker', 'Invoice currency form', 'euro', 'EUR'],
  ] as const) {
    test(`${slug} opens anchored popover, filters, selects via pointer, and submits ${expectedCode}`, async ({ page }) => {
      const preview = new ComponentPreview(page)
      await preview.open(slug)

      const formSection = preview.section(sectionTitle)
      const trigger = formSection.locator('.catalog-picker-trigger')
      const box = await trigger.boundingBox()
      expect(box && box.height >= 24).toBe(true)

      await trigger.click()
      const search = formSection.locator('.catalog-picker-search')
      await expect(search).toBeVisible()
      await expect(search).toBeFocused()

      await search.fill(query)
      const option = formSection.locator(`.catalog-picker-option[data-value="${expectedCode}"]`)
      await expect(option).toBeVisible()
      await option.click()

      await expect(trigger).toBeFocused()
      await formSection.getByRole('button', { name: 'Submit' }).click()
      await expect(formSection.locator('output')).toContainText(expectedCode)
    })
  }

  test('EmojiPicker selects skin-toned emoji via popover and supports RTL arrow keys inline', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('emoji-picker')

    const formSection = preview.section('Emoji picker in a form')
    const trigger = formSection.locator('.emoji-picker-trigger')
    await trigger.click()

    const panel = formSection.locator('.emoji-picker-panel')
    await expect(panel).toBeVisible()
    await panel.locator('[data-emoji-tone="\u{1F3FD}"]').click()
    await panel.locator('.emoji-picker-search').fill('waving')
    await panel.locator('.emoji-picker-cell').first().click()

    await expect(trigger).toBeFocused()
    await formSection.getByRole('button', { name: 'Submit' }).click()
    await expect(formSection.locator('output')).toContainText('👋🏽')

    const rtlSection = preview.section('Right to left')
    const cells = rtlSection.locator('.emoji-picker-cell')
    await cells.first().focus()
    await page.keyboard.press('ArrowLeft')
    await expect(cells.nth(1)).toBeFocused()
  })
})
