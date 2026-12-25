import { expect, test } from '@playwright/test'

test.describe('Docs-site playground features (items 743–750)', () => {
  test('743: Which component wizard recommends components and works in Ukrainian', async ({ page }) => {
    await page.goto('/#which-component')
    await expect(page.getByRole('heading', { level: 1, name: 'Which component do I need?' })).toBeVisible()
    await page.getByRole('button', { name: /Open an overlay/i }).click()
    await page.getByRole('button', { name: /Yes — block the page/i }).click()
    await expect(page.locator('.chooser__card--primary[href="#modal"]')).toBeVisible()
    await expect(page.locator('.chooser__card--primary[href="#alert-dialog"]')).toBeVisible()

    await page.selectOption('#playground-language', 'uk')
    await expect(page.getByRole('heading', { level: 1, name: 'Який компонент мені потрібен?' })).toBeVisible()
  })

  test('744, 745, 746: Component page shows good/bad examples, isolated live sandbox, and real-app slot', async ({ page }) => {
    await page.goto('/#button')

    // 744: Good & Bad examples
    await expect(page.locator('#section-good-bad .good-bad__card--good')).toBeVisible()
    await expect(page.locator('#section-good-bad .good-bad__card--bad')).toBeVisible()

    // 745: Isolated sandbox iframe runs edited markup without parent/storage access
    const frame = page.locator('iframe.live-sandbox__frame')
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts')
    const sandboxVal = await frame.getAttribute('sandbox')
    expect(sandboxVal).not.toContain('allow-same-origin')

    const editor = page.locator('textarea.live-sandbox__textarea')
    await editor.fill(
      '<um-button id="edited-btn" color="danger">Custom sandbox text</um-button>' +
      '<script>window.__storageBlocked = false; try { void localStorage.getItem("x") } catch { window.__storageBlocked = true } document.getElementById("edited-btn").dataset.isolated = String(window.__storageBlocked)</script>',
    )
    await page.locator('.live-sandbox__btn--primary').click()
    const frameLoc = page.frameLocator('iframe.live-sandbox__frame')
    await expect(frameLoc.locator('#edited-btn')).toContainText('Custom sandbox text')
    await expect(frameLoc.locator('#edited-btn')).toHaveAttribute('data-isolated', 'true')

    // 746: Real-app mockup placeholder slot
    await expect(page.locator('#section-in-apps .app-shot__card')).toBeVisible()
  })

  test('747: Changes by component lists changesets and filters by component', async ({ page }) => {
    await page.goto('/#changelog')
    await expect(page.getByRole('heading', { level: 1, name: 'Changes by component' })).toBeVisible()
    await page.selectOption('#changelog-component', 'carousel')
    await expect(page.locator('.changelog__group-title')).toContainText('Carousel')
  })

  test('748: Migration guide covers HeroUI and React Aria Components with keyboard tabs', async ({ page }) => {
    await page.goto('/#migration')
    const tabs = page.locator('.migration__tab')
    await expect(tabs).toHaveCount(2)
    await tabs.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('.migration__summary')).toContainText('React Aria Components')
  })

  test('749: Search inside guides finds prose matches and opens the guide reader', async ({ page }) => {
    await page.goto('/#guides')
    await page.locator('#guides-search-input').fill('showModal')
    const firstHit = page.locator('.guides__hit').first()
    await expect(firstHit).toBeVisible()
    await firstHit.click()
    await expect(page.locator('.guide-reader h1')).toBeVisible()
  })

  test('750: Same screen mounts live across all seven frameworks and supports side-by-side compare', async ({ page }) => {
    await page.goto('/#frameworks-compare')
    const tabs = page.locator('.compare__tab')
    await expect(tabs).toHaveCount(7)

    for (let i = 0; i < 7; i++) {
      await tabs.nth(i).click()
      await expect(page.locator('.compare-screen__form')).toBeVisible()
    }

    await page.getByRole('button', { name: 'Compare two side by side' }).click()
    await expect(page.locator('.compare-pane')).toHaveCount(2)
  })
})
