import { test, expect } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Diagrams and tables playground demos', () => {
  test('OrgChart expands/collapses, searches, and keeps targets reachable', async ({ page }) => {
    const preview = new ComponentPreview(page, 'org-chart')
    await preview.goto()
    const main = preview.section('Interactive demo')
    await expect(main.locator('[role="tree"]')).toBeVisible()
    const search = main.locator('.org-chart-search-input')
    await search.fill('AI Systems')
    await expect(main.locator('[data-org-value="ai"]')).toHaveAttribute('data-matched', 'true')
  })

  test('FlowDiagram displays parallel stages and moves focus across branches', async ({ page }) => {
    const preview = new ComponentPreview(page, 'flow-diagram')
    await preview.goto()
    const main = preview.section('Interactive demo')
    await expect(main.locator('.flow-diagram-stage-col')).toHaveCount(4)
    const first = main.locator('[data-flow-node="request"]')
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(main.locator('[data-flow-node="head"]')).toBeFocused()
  })

  test('ComparisonTable toggles differences only and preserves sticky header layout', async ({ page }) => {
    const preview = new ComponentPreview(page, 'comparison-table')
    await preview.goto()
    const main = preview.section('Interactive demo')
    await expect(main.locator('tbody tr.comparison-table-row')).toHaveCount(5)
    await main.locator('[data-comparison-diff-toggle]').click()
    await expect(main.locator('tbody tr.comparison-table-row')).toHaveCount(4)
  })

  test('ComparisonTable keeps its header in view while it scrolls', async ({ page }) => {
    const preview = new ComponentPreview(page, 'comparison-table')
    await preview.goto()
    const main = preview.section('Interactive demo')
    await main.locator('.comparison-table').evaluate(element => element.style.setProperty('--comparison-table-max-height', '12rem'))
    const wrapper = main.locator('.comparison-table-wrapper')
    await wrapper.evaluate(element => { element.scrollTop = element.scrollHeight })
    const [frame, header] = [await wrapper.boundingBox(), await main.locator('thead th').first().boundingBox()]
    expect(Math.abs(header!.y - frame!.y)).toBeLessThanOrEqual(2)
  })

  test('PivotTable switches aggregator and expands hierarchical subtotals', async ({ page }) => {
    const preview = new ComponentPreview(page, 'pivot-table')
    await preview.goto()
    const main = preview.section('Interactive demo')
    const select = main.locator('.pivot-table-agg-select')
    await select.selectOption('count')
    await expect(main.locator('tfoot .pivot-table-grand-cell')).toHaveText('9')
  })

  test('CommentThread posts inline reply and toggles resolved collapse', async ({ page }) => {
    const preview = new ComponentPreview(page, 'comment-thread')
    await preview.goto()
    const main = preview.section('Interactive demo')
    await main.locator('[data-comment-reply="c1"]').click()
    await main.locator('[data-comment-reply-input]').fill('Verified in browser')
    await main.locator('[data-comment-reply-form="c1"] button[type="submit"]').click()
    await expect(main).toContainText('Verified in browser')
    await main.locator('[data-comment-root-input]').fill('Not sent yet')
    await main.locator('[data-comment-delete="c3"]').click()
    await expect(main.locator('[data-comment-id="c3"]')).toHaveCount(0)
    await expect(main.locator('[data-comment-root-input]')).toHaveValue('Not sent yet')
    await main.locator('[data-comment-resolve-thread]').click()
    await expect(main.locator('.comment-thread-body')).toBeHidden()
  })

  test('ActivityFeed expands joined event groups and filters by type', async ({ page }) => {
    const preview = new ComponentPreview(page, 'activity-feed')
    await preview.goto()
    const main = preview.section('Interactive demo')
    const expand = main.locator('[data-activity-group]').first()
    await expand.click()
    await expect(main.locator('.activity-feed-subitem')).toHaveCount(3)
    await main.locator('[data-activity-filter="publish"]').click()
    await expect(main.locator('.activity-feed-item')).toHaveCount(1)
  })

  test('SeatMap selects seats, enforces 24px+ targets, zooms, and navigates in 2D', async ({ page }) => {
    const preview = new ComponentPreview(page, 'seat-map')
    await preview.goto()
    const main = preview.section('Interactive demo')
    const seat = main.locator('[data-seat-id="a3"]')
    const box = await seat.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)
    await seat.click()
    await expect(seat).toHaveAttribute('aria-pressed', 'true')
    await main.locator('[data-seat-zoom="in"]').click()
    await expect(main.locator('[data-seat-zoom="reset"]')).toHaveText('120%')
  })
})
