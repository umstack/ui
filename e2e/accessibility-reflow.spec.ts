import { expect, test } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { evaluateReflowMetrics, loadAccessibilityExceptions } from './accessibility-checks'

// Item 651: Check pages at 400% zoom (1280x1024 -> 320x256 CSS px) and 320px narrow width (WCAG 1.4.10).
// Covers the playground shell and every stable component from the registry automatically.
const catalog = registry.filter(component => component.status === 'stable')
const reflowExceptions = new Set(loadAccessibilityExceptions().reflow.map(entry => entry.target))

test.use({
  reducedMotion: 'reduce',
  viewport: { width: 320, height: 256 },
})

for (const route of ['/', '/#getting-started', '/#theme-builder'] as const) {
  test(`shell route ${route} reflows at 320×256 (400% zoom) without horizontal overflow`, async ({ page }) => {
    await page.goto(route)
    await expect(page.locator('#main')).toBeVisible()
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth - 1))
    expect(overflow, `Document overflow on ${route} at 320px`).toBe(0)
  })
}

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) reflows at 320×256 (400% zoom) without horizontal overflow`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    const preview = page.locator('.preview__mount')
    await expect(preview).toBeVisible()
    await expect.poll(() => preview.evaluate(node => node.childElementCount > 0 && node.getBoundingClientRect().height > 0)).toBe(true)

    const metrics = await page.evaluate(() => {
      const mount = document.querySelector<HTMLElement>('.preview__mount')!
      const topbar = document.querySelector<HTMLElement>('#topbar')
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        documentScrollWidth: document.documentElement.scrollWidth,
        previewScrollWidth: mount.scrollWidth,
        previewClientWidth: mount.clientWidth,
        previewHeight: mount.getBoundingClientRect().height,
        topbarHeight: topbar?.getBoundingClientRect().height ?? 0,
      }
    })

    const issues = evaluateReflowMetrics({
      ...metrics,
      has2dException: reflowExceptions.has(slug),
    })
    expect(issues, `Reflow issues on #${slug} at 320×256`).toEqual([])
  })
}
