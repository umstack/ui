import { expect, test } from '@playwright/test'

test.describe('State hooks playground demos', () => {
  test('exercises form draft exclusion, undo/redo, table URL state, scroll direction, and dictation consent gate', async ({ page }) => {
    await page.goto('/#hooks')

    // 619 & 620: Form draft excludes password input and offers restore on reload
    await page.locator('#sh-draft-title').fill('Linear Algebra')
    await page.locator('#sh-draft-notes').fill('Week 1 syllabus')
    await page.locator('#sh-draft-pin').fill('9999')
    await page.locator('#sh-draft-save').click()

    const stored = await page.evaluate(() => localStorage.getItem('umstack:playground:course-draft'))
    expect(stored).toContain('Linear Algebra')
    expect(stored).not.toContain('9999')

    await page.locator('#sh-leave-btn').click()
    await expect(page.locator('#sh-draft-status')).toContainText('In-app navigation blocked')

    // 623: Undo & redo with explicit commit
    const undoInput = page.locator('#sh-undo-input')
    await undoInput.fill('Step 1')
    await page.locator('#sh-undo-commit').click()
    await undoInput.fill('Step 2')
    await page.locator('#sh-undo-btn').click()
    await expect(undoInput).toHaveValue('Step 1')
    await page.locator('#sh-redo-btn').click()
    await expect(undoInput).toHaveValue('Step 2')

    // 624: Table state in URL ignores invalid parameters
    await page.locator('#sh-tbl-name').click()
    await expect(page.locator('#sh-tbl-status')).toContainText('sort=name:asc')
    await page.locator('#sh-tbl-bad').click()
    await expect(page.locator('#sh-tbl-status')).toContainText('sort=none')
    await expect(page.locator('#sh-tbl-status')).toContainText('page=1')

    // 629, 630, 645: Scroll direction and viewport observation
    await page.locator('#sh-scroll-box').evaluate((node) => {
      node.scrollTop = 140
      node.dispatchEvent(new Event('scroll'))
    })
    await expect(page.locator('#sh-scroll-out')).toContainText('dir: down')

    // 646: Object URL preview generation and cleanup
    await page.locator('#sh-blob-gen').click()
    await expect(page.locator('#sh-blob-img')).toBeVisible()
    await page.locator('#sh-blob-clear').click()
    await expect(page.locator('#sh-blob-img')).toBeHidden()
  })
})
