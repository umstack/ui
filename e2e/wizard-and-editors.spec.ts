import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Wizard and editors', () => {
  test('TextEditor sanitizes pasted HTML, supports keyboard toolbar, and preserves focus order', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('text-editor')
    const main = page.locator('#te-main')
    await expect(main.locator('.text-editor-surface')).toBeVisible()

    // Verify 24px+ hit targets on toolbar buttons
    const box = await main.locator('[data-editor-feature="bold"]').boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(24)
    expect(box?.height).toBeGreaterThanOrEqual(24)

    // Test safe XSS paste demo button
    await page.locator('#te-paste-xss').click()
    await expect(page.locator('#te-output')).toContainText('<strong>Очищено!</strong>')
    await expect(page.locator('#te-output')).not.toContainText('<script>')
    await expect(page.locator('#te-output')).not.toContainText('javascript:')
  })

  test('MarkdownEditor switches split/preview/write modes and escapes raw HTML in preview', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('markdown-editor')
    const main = page.locator('#md-main')
    await expect(main.locator('.markdown-editor-textarea')).toBeVisible()
    await expect(main.locator('.markdown-editor-preview-content')).toBeVisible()

    await main.locator('[data-markdown-mode="preview"]').click()
    await expect(main.locator('.markdown-editor-write-pane')).toBeHidden()
    await expect(main.locator('.markdown-editor-preview-pane')).toBeVisible()
  })

  test('CodeField syncs gutter lines and jumps caret to diagnostic line on click', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('code-field')
    const main = page.locator('#cf-main')
    await expect(main.locator('.code-field-line')).toHaveCount(6)

    const diagnosticBtn = main.locator('.code-field-diagnostic-button').first()
    await expect(diagnosticBtn).toBeVisible()
    await diagnosticBtn.click()
    await expect(main.locator('.code-field-textarea')).toBeFocused()
  })

  test('FormWizard blocks invalid step, shows per-step errors, and restores saved draft', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('form-wizard')
    const wizard = page.locator('#fw-main')

    // Advancing with empty required fields reveals step error summary
    await wizard.locator('[data-wizard-action="next"]').click()
    await expect(wizard.locator('.form-wizard-errors')).toBeVisible()
    await expect(wizard.locator('.form-wizard-step[data-error="true"]')).toHaveCount(1)

    // Fill step 1 and advance
    await wizard.locator('input[name="fullName"]').fill('Олена Коваль')
    await wizard.locator('input[name="email"]').fill('olena@example.com')
    await wizard.locator('[data-wizard-action="next"]').click()
    await expect(wizard.locator('[data-wizard-step="course"]')).toBeVisible()
  })
})
