import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Small display components (browser layout, focus, and pointer checks)', () => {
  test('RelativeTime reveals exact date tooltip on keyboard focus and dismisses with Escape', async ({ page }) => {
    const preview = new ComponentPreview(page, 'relative-time')
    await preview.goto()
    const time = preview.preview.locator('time.relative-time').first()
    const tip = preview.preview.locator('.relative-time-tooltip').first()
    await expect(tip).not.toBeVisible()
    await time.focus()
    await expect(tip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tip).not.toBeVisible()
  })

  test('ReactionBar meets 24px target size, opens picker, and returns focus on Escape', async ({ page }) => {
    const preview = new ComponentPreview(page, 'reaction-bar')
    await preview.goto()
    const chip = preview.preview.locator('.reaction-chip').first()
    const box = await chip.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)

    const addBtn = preview.preview.locator('.reaction-bar-add').first()
    await addBtn.click()
    const picker = preview.preview.locator('.reaction-bar-picker').first()
    await expect(picker).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(picker).not.toBeVisible()
    await expect(addBtn).toBeFocused()
  })

  test('SettingsList switches meet 24px target size and submit toggled FormData', async ({ page }) => {
    const preview = new ComponentPreview(page, 'settings-list')
    await preview.goto()
    const firstSwitch = preview.preview.locator('.settings-list-switch').first()
    const box = await firstSwitch.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)

    await firstSwitch.click()
    await preview.preview.locator('#sl-form um-button[type="submit"]').click()
    await expect(preview.preview.locator('#sl-out')).not.toContainText('email_digest=on')
  })

  test('Watermark overlay does not block pointer events or text selection underneath', async ({ page }) => {
    const preview = new ComponentPreview(page, 'watermark')
    await preview.goto()
    const overlay = preview.preview.locator('.watermark-overlay').first()
    await expect(overlay).toBeVisible()
    await expect(overlay).toHaveCSS('pointer-events', 'none')
    await expect(overlay).toHaveAttribute('aria-hidden', 'true')
    const text = preview.preview.locator('.watermark-content h4').first()
    expect(await text.evaluate(element => {
      const box = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(box.left + 5, box.top + box.height / 2))
    })).toBe(true)
  })

  test('CountUp renders final value without animating under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = new ComponentPreview(page, 'count-up')
    await preview.goto()
    await expect(preview.preview.locator('#cu-main .count-up')).toContainText('12,840')
    await expect(preview.preview.locator('#cu-main .count-up')).not.toHaveAttribute('data-animating', '')
  })
})
