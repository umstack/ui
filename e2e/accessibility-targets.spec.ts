import { expect, test } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { evaluateTargetBoxes, loadAccessibilityExceptions, type TargetBox } from './accessibility-checks'

// Item 650: Check that every interactive target is at least 24x24 CSS px (WCAG 2.2 SC 2.5.8).
// Covers every stable component from the registry automatically.
const catalog = registry.filter(component => component.status === 'stable')
const exceptions = new Set(loadAccessibilityExceptions().targetSize.map(entry => entry.target))

const targetSelector = [
  'button:not(:disabled)',
  'a[href]',
  'summary',
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="link"]',
  '[role="checkbox"]:not([aria-disabled="true"])',
  '[role="radio"]:not([aria-disabled="true"])',
  '[role="switch"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  '[role="option"]:not([aria-disabled="true"])',
  '[role="menuitem"]:not([aria-disabled="true"])',
  '[role="slider"]:not([aria-disabled="true"])',
  '[role="combobox"]:not([aria-disabled="true"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

test.use({ reducedMotion: 'reduce' })

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) interactive targets meet the 24px minimum size`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    const preview = page.locator('.preview__mount')
    await expect(preview).toBeVisible()
    await expect.poll(() => preview.evaluate(node => node.childElementCount > 0 && node.getBoundingClientRect().height > 0)).toBe(true)

    const boxes: TargetBox[] = await preview.evaluate((root, selector) => {
      const results: TargetBox[] = []
      const nodes = root.querySelectorAll(selector)
      let index = 0

      for (const node of nodes) {
        const style = getComputedStyle(node)
        if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
        if (node.closest('[hidden], [aria-hidden="true"], [inert]')) continue
        // Skip visually hidden native inputs whose visible label/wrapper is the clickable target.
        const rect = node.getBoundingClientRect()
        if (rect.width <= 1 && rect.height <= 1 && style.clipPath.includes('50%')) continue
        if (rect.width === 0 && rect.height === 0) continue

        const tag = node.tagName.toLowerCase()
        const parent = node.parentElement
        const inlineInProse = tag === 'a' && style.display === 'inline' && Boolean(parent?.closest('p, li, dd, blockquote'))
        const label = (
          node.getAttribute('aria-label') ||
          node.textContent?.replace(/\s+/g, ' ').trim() ||
          node.getAttribute('name') ||
          tag
        ).slice(0, 60)

        results.push({
          id: `${tag}#${++index}`,
          tag,
          label,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          inlineInProse,
        })
      }
      return results
    }, targetSelector)

    const violations = evaluateTargetBoxes(boxes).filter(v => !exceptions.has(`${slug}:${v.label}`) && !exceptions.has(slug))
    expect(violations, `Undersized targets (< 24px) in #${slug}`).toEqual([])
  })
}
