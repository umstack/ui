import { expect, test } from '@playwright/test'

test.describe('Localization & playground languages', () => {
  test('renders the built-in localization catalog and guides on #localization', async ({ page }) => {
    await page.goto('/#localization')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const table = page.locator('.localization-catalog__table')
    await expect(table).toBeVisible()
    await expect(table.locator('tbody tr').first()).toBeVisible()
    await expect(table).toContainText('alert.dismiss')
  })

  test('switches the playground UI and demos live across languages including Arabic RTL', async ({ page }) => {
    await page.goto('/#pagination')
    const languageSelect = page.locator('#playground-language')
    await expect(languageSelect).toBeVisible()

    // Switch to Ukrainian
    await languageSelect.selectOption('uk')
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    // Switch to Arabic: whole playground flips to RTL while code blocks remain LTR
    await languageSelect.selectOption('ar')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    const codeBlock = page.locator('pre.code__block').first()
    if (await codeBlock.count()) {
      await expect(codeBlock).toHaveAttribute('dir', 'ltr')
    }

    // Choice persists across reload without flashing English
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(languageSelect).toHaveValue('ar')
  })
})
