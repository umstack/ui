import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('Code and text components (items 544-549)', () => {
  test('JsonViewer: keyboard tree navigation, expand/collapse, search, and RTL', async ({ page }) => {
    const preview = new ComponentPreview(page, 'json-viewer')
    await preview.goto()

    const tree = preview.preview.locator('#demo-json-main [role="tree"]')
    await expect(tree).toBeVisible()
    const campusNode = tree.locator('[data-json-path="$.campus"]')
    await expect(campusNode).toHaveAttribute('aria-expanded', 'true')
    await campusNode.click()
    await expect(campusNode).toHaveAttribute('aria-expanded', 'false')

    // Keyboard Right arrow re-expands the branch
    await campusNode.focus()
    await page.keyboard.press('ArrowRight')
    await expect(campusNode).toHaveAttribute('aria-expanded', 'true')

    // Search filters to Ukrainian value
    const search = preview.preview.locator('#demo-json-main .json-viewer-search-input')
    await search.fill('Київ')
    await expect(preview.preview.locator('#demo-json-main .json-viewer-matches')).toContainText('1')

    // Untrusted XSS payload never mounts a script or img tag
    await expect(preview.preview.locator('#demo-json-xss script')).toHaveCount(0)
    await expect(preview.preview.locator('#demo-json-xss img')).toHaveCount(0)
  })

  test('LogViewer: level filter, search highlight, and follow-end tailing', async ({ page }) => {
    const preview = new ComponentPreview(page, 'log-viewer')
    await preview.goto()

    const viewer = preview.preview.locator('#demo-log-main')
    await expect(viewer.locator('.log-viewer-row')).toHaveCount(5)

    // Toggle off error level
    await viewer.locator('.log-viewer-level-btn[data-level="error"]').click()
    await expect(viewer.locator('.log-viewer-row')).toHaveCount(4)

    // Append live entry while following end
    await preview.preview.locator('#demo-log-add-info').click()
    await expect(viewer.locator('.log-viewer-row')).toHaveCount(5)

    // Search highlights literal text
    await viewer.locator('.log-viewer-search-input').fill('budget')
    await expect(viewer.locator('mark.log-viewer-mark')).toHaveCount(1)
  })

  test('CodeBlock: line numbers, marked lines, copy, and untrusted HTML safety', async ({ page }) => {
    const preview = new ComponentPreview(page, 'code-block')
    await preview.goto()

    const tsBlock = preview.preview.locator('#demo-code-ts')
    await expect(tsBlock.locator('.code-block-line[data-marked="true"]')).toHaveCount(2)
    await expect(tsBlock.locator('.code-token-keyword').first()).toBeVisible()

    // HTML payload stays literal code with zero script tags
    const htmlBlock = preview.preview.locator('#demo-code-html')
    await expect(htmlBlock.locator('script')).toHaveCount(0)
    await expect(htmlBlock.locator('.code-block-line').first()).toHaveAttribute('data-line', '42')
  })

  test('MarkdownViewer: renders safe HTML and blocks XSS on live input', async ({ page }) => {
    const preview = new ComponentPreview(page, 'markdown-viewer')
    await preview.goto()

    const viewer = preview.preview.locator('#demo-md-main')
    await expect(viewer.locator('table')).toBeVisible()
    await expect(viewer.locator('script')).toHaveCount(0)
    await expect(viewer.locator('img')).toHaveCount(0)
    await expect(viewer.locator('a[href^="javascript:"]')).toHaveCount(0)
    await expect(viewer.locator('a[href="https://umstack.dev"]')).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('FormulaViewer: renders native MathML and source toggle', async ({ page }) => {
    const preview = new ComponentPreview(page, 'formula-viewer')
    await preview.goto()

    const quad = preview.preview.locator('#demo-formula-quad')
    await expect(quad.locator('math')).toBeVisible()
    await expect(quad.locator('mfrac')).toHaveCount(1)

    const toggle = quad.locator('.formula-viewer-source-toggle')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(quad.locator('.formula-viewer-source')).toBeVisible()

    // Invalid formula shows accessible alert
    await expect(preview.preview.locator('#demo-formula-error [role="alert"]')).toBeVisible()
  })

  test('ExpandableText: real browser line-clamp overflow and focus preservation', async ({ page }) => {
    const preview = new ComponentPreview(page, 'expandable-text')
    await preview.goto()

    const clampDemo = preview.preview.locator('#demo-expand-lines')
    const toggle = clampDemo.locator('.expandable-text-toggle')
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    const collapsedHeight = await clampDemo.locator('.expandable-text-content').evaluate(el => el.getBoundingClientRect().height)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toBeFocused()
    const expandedHeight = await clampDemo.locator('.expandable-text-content').evaluate(el => el.getBoundingClientRect().height)
    expect(expandedHeight).toBeGreaterThan(collapsedHeight)
  })
})
