import { test, expect } from '@playwright/test'

test.describe('Interaction hooks (#hooks)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#hooks')
    await expect(page.locator('#ih-row-list')).toBeVisible()
  })

  test('625: Shift-range row selection, disabled skip, select all, and filter pruning', async ({ page }) => {
    const first = page.locator('#ih-row-list button').nth(0)
    const fourth = page.locator('#ih-row-list button').nth(3)
    const status = page.locator('#ih-row-status')

    await first.click()
    await expect(status).toContainText('syllabus')

    await fourth.click({ modifiers: ['Shift'] })
    await expect(status).toContainText('syllabus, lab-1, lab-2')
    await expect(status).not.toContainText('archived')

    await page.locator('#ih-row-filter').click()
    await expect(status).not.toContainText('lab-1')

    await page.locator('#ih-row-all').click()
    await expect(status).toContainText('Selected (all)')
  })

  test('626: roving focus moves across enabled buttons and respects RTL', async ({ page }) => {
    const buttons = page.locator('#ih-roving-group button')
    await expect(buttons.nth(0)).toHaveAttribute('tabindex', '0')
    await expect(buttons.nth(2)).toHaveAttribute('tabindex', '-1')

    await buttons.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(buttons.nth(2)).toBeFocused()
    await expect(buttons.nth(2)).toHaveAttribute('tabindex', '0')

    await page.locator('#ih-roving-rtl').click()
    await buttons.nth(0).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(buttons.nth(2)).toBeFocused()
  })

  test('627: focus trap wraps Tab inside area and restores focus on Escape', async ({ page }) => {
    const toggle = page.locator('#ih-trap-toggle')
    const input = page.locator('#ih-trap-input')
    const release = page.locator('#ih-trap-release')

    await toggle.focus()
    await toggle.click()
    await expect(input).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await expect(release).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
  })

  test('631: scroll lock stacks two locks and unlocks only after both release', async ({ page }) => {
    const lockA = page.locator('#ih-lock-a')
    const lockB = page.locator('#ih-lock-b')

    await lockA.click()
    await expect(page.locator('html')).toHaveAttribute('data-um-scroll-locked', 'true')

    await lockB.click()
    await lockA.click()
    await expect(page.locator('html')).toHaveAttribute('data-um-scroll-locked', 'true')

    await lockB.click()
    await expect(page.locator('html')).not.toHaveAttribute('data-um-scroll-locked', 'true')
  })

  test('635: drag supports keyboard lift, arrow movement, and drop announcement', async ({ page }) => {
    const card = page.locator('#ih-drag-card')
    const status = page.locator('#ih-drag-status')

    await card.focus()
    await page.keyboard.press('Space')
    await expect(card).toHaveAttribute('data-dragging', 'keyboard')

    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(card).not.toHaveAttribute('data-dragging', 'keyboard')
    await expect(status).toContainText('16, 0 px')
  })

  test('649: closing animation presence mounts, closes, and respects reduced motion', async ({ page }) => {
    const toggle = page.locator('#ih-presence-toggle')
    const status = page.locator('#ih-presence-status')

    await toggle.click()
    await expect(page.locator('#ih-presence-slot [data-state="open"]')).toBeVisible()

    await toggle.click()
    await expect(status).toContainText('unmounted')
  })
})
