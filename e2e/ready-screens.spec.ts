import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { READY_SCREEN_SLUGS } from '../playground/src/ready-screens-data'

test.use({ reducedMotion: 'reduce' })

test.describe('Ready screens — responsive layout, frameworks, states, and accessibility', () => {
  test('every ready screen renders on desktop and phone without horizontal overflow', async ({ page }) => {
    for (const viewport of [{ width: 1280, height: 840 }, { width: 375, height: 812 }]) {
      await page.setViewportSize(viewport)
      for (const slug of READY_SCREEN_SLUGS) {
        await page.goto(`/#${slug}`)
        const screen = page.locator(`.preview__mount [data-screen="${slug}"]`)
        await expect(screen).toBeVisible()
        const overflow = await page.locator('.preview__mount').evaluate(node => Math.max(0, node.scrollWidth - node.clientWidth - 1))
        expect(overflow, `${slug} at ${viewport.width}px`).toBe(0)
      }
    }
  })

  test('switching live frameworks mounts all 7 adapters cleanly on screen-auth and screen-dashboard', async ({ page }) => {
    for (const slug of ['screen-auth', 'screen-dashboard'] as const) {
      await page.goto(`/#${slug}`)
      const fwSelect = page.locator('.preview__mount [data-ready-framework]')
      for (const fw of ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']) {
        await fwSelect.selectOption(fw)
        await expect(page.locator(`.preview__mount [data-screen="${slug}"]`)).toBeVisible()
        await expect(page.locator('.preview__mount .preview__error')).toHaveCount(0)
      }
    }
  })

  test('state switcher transitions through empty, loading, error, and recovers via Retry', async ({ page }) => {
    await page.goto('/#screen-list')
    const stateSelect = page.locator('.preview__mount [data-ready-state]')

    await stateSelect.selectOption('loading')
    await expect(page.locator('.preview__mount [aria-busy="true"]')).toBeVisible()

    await stateSelect.selectOption('empty')
    await expect(page.locator('.preview__mount [data-action="restore"]')).toBeVisible()

    await stateSelect.selectOption('error')
    await page.locator('.preview__mount [data-action="retry"]').click()
    await expect(stateSelect).toHaveValue('ready')
    await expect(page.locator('.preview__mount table')).toBeVisible()
  })

  test('printable report hides controls in print media and passes axe WCAG A/AA', async ({ page }) => {
    await page.goto('/#screen-report')
    await expect(page.locator('.preview__mount [data-screen="screen-report"]')).toBeVisible()

    const { violations } = await new AxeBuilder({ page })
      .include('.preview__mount')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations).toEqual([])

    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.preview__mount .rs-toolbar')).toBeHidden()
    await expect(page.locator('.preview__mount .rs-report-sheet')).toBeVisible()
  })

  test('Ukrainian locale and RTL direction update screen copy and layout without violations', async ({ page }) => {
    await page.goto('/#screen-approvals')
    await page.locator('#playground-language').selectOption('uk')
    await expect(page.locator('.preview__mount [data-screen="screen-approvals"] h3')).toContainText('Вхідні погодження')

    await page.locator('#preview-rtl').click()
    await expect(page.locator('.preview__viewport')).toHaveAttribute('dir', 'rtl')
    const overflow = await page.locator('.preview__mount').evaluate(node => Math.max(0, node.scrollWidth - node.clientWidth - 1))
    expect(overflow).toBe(0)
  })
})
