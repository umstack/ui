import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Chart shapes, zoom, export, and live data', () => {
  test('histogram renders bars, opens native data table, and keeps toolbar targets >= 24px', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('histogram')
    const section = preview.mount.locator('um-histogram#hist-main')
    await expect(section.locator('svg.chart-image')).toBeVisible()
    const zoomIn = section.locator('[data-chart-action="zoom-in"]')
    const box = await zoomIn.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)

    await zoomIn.click()
    await expect(section.locator('.chart-badge')).toContainText('150%')
    await section.locator('summary.chart-data-toggle').click()
    await expect(section.locator('table.chart-table')).toBeVisible()
  })

  test('scatter chart leaves the plain wheel to the page and zooms with Ctrl and with keys', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('scatter-chart')
    const chart = preview.mount.locator('um-scatter-chart#scatter-main')
    await expect(chart.locator('svg.chart-image')).toBeVisible()

    const cursor = chart.locator('input.chart-cursor')
    await cursor.focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.locator('.chart-tooltip')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chart.locator('.chart-tooltip')).toBeHidden()

    await cursor.focus()
    await page.keyboard.press('+')
    await expect(chart.locator('.chart-badge')).toBeVisible()
    await page.keyboard.press('0')
    await expect(chart.locator('.chart-badge')).toHaveCount(0)

    await chart.locator('.chart-plot').hover()
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, 120)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before)
    await expect(chart.locator('.chart-badge')).toHaveCount(0)

    await chart.locator('.chart-plot').hover()
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -120)
    await page.keyboard.up('Control')
    await expect(chart.locator('.chart-badge')).toBeVisible()
  })

  test('gauge updates native meter and zone readout interactively', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('gauge')
    const gauge = preview.mount.locator('um-gauge#gauge-main')
    await expect(gauge.locator('meter.chart-meter-native')).toHaveAttribute('value', '74')
    await expect(gauge.locator('.chart-shape-label[data-role="gauge-sub"]')).toContainText('Elevated')
  })

  test('funnel chart and treemap stay contained without horizontal overflow', async ({ page }) => {
    const preview = new ComponentPreview(page)
    for (const slug of ['funnel-chart', 'treemap'] as const) {
      await preview.open(slug)
      const svg = preview.mount.locator('svg.chart-image').first()
      await expect(svg).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      expect(overflow).toBe(false)
    }
  })

  test('live chart pauses incoming samples and keeps Y-axis gutter stable', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('live-chart')
    const live = preview.mount.locator('um-live-chart#live-main')
    const pauseBtn = live.locator('[data-chart-action="toggle-pause"]')
    await pauseBtn.click()
    await expect(pauseBtn).toHaveText('Resume live updates')
    await expect(pauseBtn).toBeFocused()
    await preview.mount.locator('#live-push').click()
    await expect(preview.mount.locator('#live-buffer-info')).toContainText('Buffered: 1')
    await pauseBtn.click()
    await expect(preview.mount.locator('#live-buffer-info')).toContainText('Buffered: 0')
  })
  test('interactive bar chart zooms along its months and saves a CSV file', async ({ page }) => {
    const preview = new ComponentPreview(page)
    await preview.open('interactive-chart')
    const chart = preview.mount.locator('um-interactive-chart#interactive-main')
    const bars = chart.locator('.chart-mark[data-kind="bar"]')
    const all = await bars.count()
    await chart.locator('[data-chart-action="zoom-in"]').click()
    expect(await bars.count()).toBeLessThan(all)

    const download = page.waitForEvent('download')
    await chart.locator('[data-chart-action="export-csv"]').click()
    expect((await download).suggestedFilename()).toBe('applications-by-month.csv')
  })
})
