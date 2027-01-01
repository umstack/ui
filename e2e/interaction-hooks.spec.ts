import { test, expect, type Page } from '@playwright/test'

type Point = { x: number; y: number }

/** The playground scrolls its main column, not the document. */
const scrollTop = (page: Page) => page.locator('#main').evaluate(main => main.scrollTop)

/** A finger that really scrolls, unlike dispatched pointer events. */
async function touch(page: Page, from: Point, to: Point) {
  const client = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await send('touchStart', [from])
  for (let step = 1; step <= 8; step++) {
    await send('touchMove', [{ x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8 }])
  }
  await send('touchEnd', [])
  await client.detach()
}

async function center(page: Page, selector: string): Promise<Point> {
  const locator = page.locator(selector)
  await locator.scrollIntoViewIfNeeded()
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test.describe('Interaction hooks (#hooks)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#hooks')
    await expect(page.locator('#ih-row-list button').first()).toBeVisible()
  })

  test('625: Shift selects a range, skips the archived row, and keeps focus on the row', async ({ page }) => {
    const rows = page.locator('#ih-row-list button')
    const status = page.locator('#ih-row-status')

    await rows.nth(0).click()
    await rows.nth(3).click({ modifiers: ['Shift'] })
    await expect(status).toHaveText('Selected 3 of 4: Algebra syllabus, Lab 1: Vectors, Lab 2: Matrices')
    await expect(rows.nth(3)).toBeFocused()

    await page.locator('#ih-row-filter').click()
    await expect(status).toHaveText('Selected 1 of 2: Algebra syllabus')
    await page.locator('#ih-row-all').click()
    await expect(status).toHaveText('Selected 2 of 2: Algebra syllabus, Final exam rubric')
  })

  test('626: arrow keys move across enabled buttons and follow the text direction', async ({ page }) => {
    const buttons = page.locator('#ih-roving-group button')
    await buttons.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(buttons.nth(2)).toBeFocused()
    await expect(buttons.nth(2)).toHaveAttribute('tabindex', '0')

    await page.locator('#ih-roving-rtl').click()
    await buttons.nth(0).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(buttons.nth(2)).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.locator('#ih-roving-rtl')).toBeFocused()
  })

  test('627: focus trap keeps Tab inside the panel and returns focus on Escape', async ({ page }) => {
    const toggle = page.locator('#ih-trap-toggle')
    const input = page.locator('#ih-trap-input')

    await toggle.click()
    await expect(input).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.locator('#ih-trap-release')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
  })

  test('631: two scroll locks stop the page without moving it, until both are released', async ({ page }) => {
    const html = page.locator('html')
    const lockA = page.locator('#ih-lock-a')
    const lockB = page.locator('#ih-lock-b')
    await page.emulateMedia({ reducedMotion: 'reduce' }) // The page scrolls smoothly otherwise.
    await lockA.scrollIntoViewIfNeeded()
    const place = () => lockA.evaluate(node => {
      const { left, top } = node.getBoundingClientRect()
      return { left, top }
    })
    const before = await place()

    await lockA.click()
    await lockB.click()
    expect(await place()).toEqual(before)
    await page.mouse.wheel(0, 400)
    // Two frames, so a page that still scrolls has moved by now.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    expect(await place()).toEqual(before)

    await lockA.click()
    await expect(html).toHaveAttribute('data-um-scroll-locked', 'true')
    await lockB.click()
    await expect(html).not.toHaveAttribute('data-um-scroll-locked')
    expect(await place()).toEqual(before)
  })

  test('633: a held mouse button fires once, and its release does not click', async ({ page }) => {
    const button = page.locator('#ih-longpress-btn')
    await button.evaluate(node => node.addEventListener('click', () => { node.dataset.clicks = String(Number(node.dataset.clicks ?? 0) + 1) }))

    await button.hover()
    await page.mouse.down()
    await expect(page.locator('#ih-longpress-status')).toHaveText('Long presses: 1')
    await page.mouse.up()
    await expect(button).not.toHaveAttribute('data-clicks')

    await button.focus()
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('data-clicks', '1')
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('data-clicks', '2')
  })

  test('635: the keyboard lifts, moves, and drops the card', async ({ page }) => {
    const card = page.locator('#ih-drag-card')
    await card.focus()
    await page.keyboard.press('Space')
    await expect(card).toHaveAttribute('data-dragging', 'keyboard')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(card).not.toHaveAttribute('data-dragging')
    await expect(page.locator('#ih-drag-status')).toHaveText('Position: 16, 0 px')
  })

  test('649: the notice plays its closing animation before it leaves the page', async ({ page }) => {
    const toggle = page.locator('#ih-presence-toggle')
    const notice = page.locator('#ih-presence-slot [data-state]')
    await toggle.click()
    await expect(notice).toHaveAttribute('data-state', 'open')
    await notice.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)))

    // `finished` is rejected when the notice leaves the page before the animation ends.
    const closing = await notice.evaluateHandle((node, button) => {
      (button as HTMLElement).click()
      return { finished: Promise.all(node.getAnimations().map(async animation => `${(await animation.finished as CSSAnimation).animationName}`)) }
    }, await toggle.elementHandle())
    expect(await closing.evaluate(({ finished }) => finished)).toEqual(['um-appearance-out'])
    await expect(notice).toHaveCount(0)
  })

  test('649: the notice leaves at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const toggle = page.locator('#ih-presence-toggle')
    await toggle.click()
    await toggle.click()
    expect(await page.locator('#ih-presence-slot').textContent()).toBe('')
  })
})

test.describe('Interaction hooks with a finger', () => {
  test.use({ hasTouch: true })

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }) // The page scrolls smoothly otherwise.
    await page.goto('/#hooks')
    await expect(page.locator('#ih-row-list button').first()).toBeVisible()
  })

  test('634: a horizontal move is a swipe, a vertical one scrolls the page', async ({ page }) => {
    const card = await center(page, '#ih-swipe-card')
    await touch(page, card, { x: card.x - 120, y: card.y })
    await expect(page.locator('#ih-swipe-status')).toContainText('Last swipe: left')

    const top = await scrollTop(page)
    await touch(page, card, { x: card.x, y: card.y - 160 })
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(top)
    await expect(page.locator('#ih-swipe-status')).toContainText('Last swipe: left')
  })

  test('635: a finger drags the card and the page does not scroll', async ({ page }) => {
    const card = await center(page, '#ih-drag-card')
    const top = await scrollTop(page)
    await touch(page, card, { x: card.x + 40, y: card.y - 80 })
    await expect(page.locator('#ih-drag-status')).toHaveText('Position: 40, -80 px')
    expect(await scrollTop(page)).toBe(top)
  })
})
