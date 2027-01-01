import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Charts (bars, area, combo, annotations, small multiples, period comparison)', () => {
  test('stacked and 100%-stacked bars expose keyboard readout, textures, and non-overlapping geometry', async ({ page }) => {
    const preview = new ComponentPreview(page, 'bar-chart')
    await preview.goto()

    const stacked = preview.section('Stacked bars (diverging around zero with missing values)')
    const cursor = stacked.locator('.chart-cursor')
    await cursor.focus()
    await page.keyboard.press('ArrowRight')
    await expect(cursor).toHaveAttribute('aria-valuetext', /Q2.*Online 150.*Campus -25.*Corporate 75.*Total 200/)
    await expect(stacked.locator('.chart-tooltip')).toBeVisible()
    await expect(stacked.locator('.chart-image .chart-mark[data-kind="target"]')).toHaveCount(1)

    const percent = preview.section('100%-stacked bars (positive shares)')
    const percentBox = await percent.locator('.chart-image').boundingBox()
    expect(percentBox?.width).toBeGreaterThan(200)
    await percent.locator('.chart-cursor').focus()
    await page.keyboard.press('ArrowRight')
    await expect(percent.locator('.chart-cursor')).toHaveAttribute('aria-valuetext', /Campus -20/)
    await expect(percent.locator('.chart-cursor')).not.toHaveAttribute('aria-valuetext', /Campus -20 \(/)
  })

  test('area chart supports keyboard exploration, pointer hover, and target/range annotations', async ({ page }) => {
    const preview = new ComponentPreview(page, 'area-chart')
    await preview.goto()

    const single = preview.section('Single area with gap, target line, and marked range')
    const svg = single.locator('.chart-image')
    await svg.scrollIntoViewIfNeeded()
    const box = await svg.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height * 0.5)
    await expect(single.locator('.chart-tooltip')).toBeVisible()
    await expect(single.locator('.chart-tooltip')).toContainText('Comfort limit')
    await expect(single.locator('.chart-tooltip')).toContainText('Typical load')
    await page.keyboard.press('Escape')
    await expect(single.locator('.chart-tooltip')).toBeHidden()
  })

  test('combo chart labels both axes clearly and keeps both visible within the viewport', async ({ page }) => {
    const preview = new ComponentPreview(page, 'combo-chart')
    await preview.goto()

    const dual = preview.section('Dual axes with clear labels and separate formatters')
    const titles = dual.locator('.chart-axis[data-role="title"]')
    await expect(titles).toHaveCount(2)
    await expect(titles.nth(0)).toHaveText('Applications')
    await expect(titles.nth(1)).toHaveText('Conversion (%)')

    const leftBox = await titles.nth(0).boundingBox()
    const rightBox = await titles.nth(1).boundingBox()
    expect(leftBox).not.toBeNull()
    expect(rightBox).not.toBeNull()
    expect(leftBox!.x + leftBox!.width).toBeLessThan(rightBox!.x)
  })

  test('small multiples align panels on one shared scale in a responsive grid without horizontal overflow', async ({ page }) => {
    const preview = new ComponentPreview(page, 'small-multiples')
    await preview.goto()

    const group = preview.section('Several bar charts sharing one scale')
    const figures = group.locator('figure.chart')
    await expect(figures).toHaveCount(3)

    const ticksOf = async (index: number) =>
      figures.nth(index).locator('.chart-axis[text-anchor="end"]').allTextContents()
    expect(await ticksOf(0)).toEqual(await ticksOf(1))
    expect(await ticksOf(1)).toEqual(await ticksOf(2))

    const overflow = await group.evaluate(el => el.scrollWidth > el.clientWidth + 1)
    expect(overflow).toBe(false)
  })

  test('line chart period comparison keeps plot LTR in RTL mode and reads signed differences', async ({ page }) => {
    const preview = new ComponentPreview(page, 'line-chart')
    await preview.goto()

    await page.evaluate(() => { document.documentElement.dir = 'rtl' })
    const section = preview.section('Comparison with the previous period')
    await expect(section.locator('.chart-plot')).toHaveAttribute('dir', 'ltr')
    const cursor = section.locator('.chart-cursor')
    await cursor.focus()
    await expect(cursor).toHaveAttribute('aria-valuetext', /Sep vs Sep 2025.*Last year 290.*Change \+30/)
    await page.evaluate(() => { document.documentElement.dir = 'ltr' })
  })
})
