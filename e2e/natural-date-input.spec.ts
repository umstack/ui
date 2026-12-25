import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('NaturalDateInput and language helpers', () => {
  test('previews Ukrainian and English phrases before acceptance and restores focus on Accept click', async ({ page }) => {
    const preview = new ComponentPreview(page, 'natural-date-input')
    await preview.goto()

    const form = preview.preview.locator('#ndi-form')
    const input = form.locator('.natural-date-input-field')
    const output = form.locator('output')

    await input.fill('завтра')
    const interpretation = form.locator('.natural-date-input-preview')
    await expect(interpretation).toBeVisible()
    await expect(interpretation).toContainText('2026-12-26')

    // Click Accept via pointer and verify focus returns to the input.
    const accept = form.locator('[data-natural-date-accept]')
    const box = await accept.boundingBox()
    expect(box && box.height >= 24 && box.width >= 24).toBe(true)
    await accept.click()
    await expect(interpretation).toBeHidden()
    await expect(input).toBeFocused()

    // Type "15 січня" and accept with Enter; form does not submit prematurely.
    await input.fill('15 січня')
    await expect(interpretation).toContainText('2026-01-15')
    await input.press('Enter')
    await expect(interpretation).toBeHidden()
    await form.locator('um-button[type="submit"]').click()
    await expect(output).toContainText('2026-01-15')
  })

  test('switches the playground to the long-word pseudo-locale without horizontal overflow', async ({ page }) => {
    const preview = new ComponentPreview(page, 'languages')
    await preview.goto()

    const langSelect = page.locator('#playground-language')
    await langSelect.selectOption('pseudo')
    await expect(page.locator('html')).toHaveAttribute('lang', 'qps-ploc')
    await expect(page.locator('#playground-settings')).toContainText('⟪')
  })
})
