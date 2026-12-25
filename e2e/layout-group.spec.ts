import { expect, test } from '@playwright/test'

test.describe('Layout group (610-618) real browser geometry and accessibility', () => {
  test('610 OverflowList collapses items to +N and exposes hidden items in keyboard menu', async ({ page }) => {
    await page.goto('/#overflow-list')
    const trigger = page.locator('#overflow-main .overflow-list-trigger')
    await expect(trigger).toBeVisible()
    await expect(trigger).toHaveText(/\+\d+/)
    await trigger.click()
    const menu = page.locator('#overflow-main .overflow-list-menu')
    await expect(menu).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(menu).toBeHidden()
    await expect(page.locator('#overflow-status')).toContainText('Selected topic:')
  })

  test('611 ContainerVisibility toggles visibility by container width and removes hidden content from a11y tree', async ({ page }) => {
    await page.goto('/#container-visibility')
    const range = page.locator('#cv-width-range')
    // Wide (640px): above="sm" and min-width="600" visible; below="sm" hidden
    await range.fill('640')
    await range.dispatchEvent('input')
    await expect(page.getByText('Visible at ≥ 480px')).toBeVisible()
    await expect(page.getByText('Compact view')).toBeHidden()
    await expect(page.getByText('Custom pixel rule')).toBeVisible()

    // Narrow (340px): below="sm" visible; above="sm" and min-width="600" hidden from visual + a11y tree
    await range.fill('340')
    await range.dispatchEvent('input')
    await expect(page.getByText('Compact view')).toBeVisible()
    await expect(page.getByText('Visible at ≥ 480px')).toBeHidden()
    await expect(page.getByText('Custom pixel rule')).toBeHidden()
  })

  test('612 StickySection keeps focused body buttons completely clear of sticky header and footer', async ({ page }) => {
    await page.goto('/#sticky-section')
    const section = page.locator('section.sticky-section').first()
    const header = section.locator('header.sticky-section-header')
    const footer = section.locator('footer.sticky-section-footer')
    const lastBtn = section.getByRole('button', { name: 'Open week 12' })

    await lastBtn.focus()
    const [headerBox, footerBox, btnBox] = await Promise.all([
      header.boundingBox(),
      footer.boundingBox(),
      lastBtn.boundingBox(),
    ])
    expect(headerBox).not.toBeNull()
    expect(footerBox).not.toBeNull()
    expect(btnBox).not.toBeNull()
    expect(btnBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1)
    expect(btnBox!.y + btnBox!.height).toBeLessThanOrEqual(footerBox!.y + 1)
  })

  test('613 Masonry packs uneven cards while preserving sequential Tab order', async ({ page }) => {
    await page.goto('/#masonry')
    const masonry = page.locator('.masonry').first()
    await expect(masonry).toHaveAttribute('data-masonry-ready', '')
    const buttons = masonry.getByRole('button')
    await buttons.first().focus()
    await expect(buttons.nth(0)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(buttons.nth(1)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(buttons.nth(2)).toBeFocused()
  })

  test('614 SplitTabs turns two columns into tabs when narrow and keeps input state in both sides', async ({ page }) => {
    await page.goto('/#split-tabs')
    const note = page.locator('#split-demo-note')
    const check = page.locator('#split-demo-check')
    const tablist = page.locator('#split-demo [role="tablist"]')

    // Starts narrow (420px) -> tabs visible
    await expect(tablist).toBeVisible()
    await note.fill('Edited in narrow tab')
    await tablist.getByRole('tab', { name: 'Checklist' }).click()
    await expect(check).toBeVisible()
    await check.fill('Updated checklist state')

    // Widen container to 760px -> two columns, tablist hidden, both inputs visible with retained state
    const range = page.locator('#split-width-range')
    await range.fill('760')
    await range.dispatchEvent('input')
    await expect(tablist).toBeHidden()
    await expect(note).toBeVisible()
    await expect(check).toBeVisible()
    await expect(note).toHaveValue('Edited in narrow tab')
    await expect(check).toHaveValue('Updated checklist state')
  })

  test('615 SnapRow snaps cards with keyboard keys and updates visible position', async ({ page }) => {
    await page.goto('/#snap-row')
    const row = page.locator('#snap-row-main')
    const track = row.locator('.snap-row-track')
    const position = row.locator('.snap-row-position')
    await expect(position).toHaveText('1 / 5')
    await track.focus()
    await page.keyboard.press('ArrowRight')
    await expect(position).toHaveText('2 / 5')
    await page.keyboard.press('End')
    await expect(position).toHaveText('5 / 5')
  })

  test('616 AutoHideHeader hides on scroll down, returns on scroll up and focus, and stays with reduced motion', async ({ page }) => {
    await page.goto('/#auto-hide-header')
    const frame = page.locator('#auto-hide-frame')
    const header = page.locator('#auto-hide-demo header.auto-hide-header')
    await frame.evaluate(el => { el.scrollTop = 180 })
    await expect(header).toHaveAttribute('data-hidden', 'true')

    await header.getByRole('button', { name: 'Table of contents' }).focus()
    await expect(header).not.toHaveAttribute('data-hidden', 'true')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('body').click()
    await frame.evaluate(el => { el.scrollTop = 260 })
    await expect(header).not.toHaveAttribute('data-hidden', 'true')
  })

  test('617 Heading decouples semantic h1/h3 level from shared visual font size', async ({ page }) => {
    await page.goto('/#heading')
    const h1Size = await page.locator('h1.typography-heading').first().evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))
    const h3Size = await page.locator('h3.typography-heading').first().evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))
    expect(h3Size).toBeGreaterThan(h1Size)
  })

  test('618 VisuallyHidden focusable skip link expands to visible box on focus', async ({ page }) => {
    await page.goto('/#visually-hidden')
    const skipLink = page.getByRole('link', { name: 'Skip to course summary' })
    const hiddenBox = await skipLink.boundingBox()
    expect(hiddenBox!.width).toBeLessThanOrEqual(2)
    await skipLink.focus()
    const visibleBox = await skipLink.boundingBox()
    expect(visibleBox!.width).toBeGreaterThan(80)
    expect(visibleBox!.height).toBeGreaterThanOrEqual(24)
  })
})
