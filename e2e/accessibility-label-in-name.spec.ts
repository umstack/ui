import { expect, test } from '@playwright/test'
import { checkLabelInName } from '../packages/core/src/a11y'
import { registry } from '../playground/src/registry'
import { loadAccessibilityExceptions } from './accessibility-checks'

// Item 656: Check that visible text is part of the spoken accessible name (WCAG 2.1 SC 2.5.3).
// Covers every stable component from the registry automatically.
const catalog = registry.filter(component => component.status === 'stable')
const exceptions = new Set(loadAccessibilityExceptions().labelInName.map(entry => entry.target))

const controlSelector = [
  'button',
  'a[href]',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="option"]',
].join(', ')

test.use({ reducedMotion: 'reduce' })

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) preserves visible labels inside spoken accessible names`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    const preview = page.locator('.preview__mount')
    await expect(preview).toBeVisible()
    await expect.poll(() => preview.evaluate(node => node.childElementCount > 0 && node.getBoundingClientRect().height > 0)).toBe(true)

    const items = await preview.evaluate((root, selector) => {
      const hidden = (el: Element): boolean => {
        const style = getComputedStyle(el)
        return el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true' || style.display === 'none' || style.visibility === 'hidden'
      }
      const isSrOnly = (el: Element): boolean => {
        const style = getComputedStyle(el)
        return style.clipPath.includes('50%') || el.classList.contains('sr-only')
      }
      const extractText = (el: Element, includeSrOnly: boolean): string => {
        const parts: string[] = []
        const walk = (node: Node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent?.trim()
            if (text) parts.push(text)
            return
          }
          if (node.nodeType !== Node.ELEMENT_NODE) return
          const child = node as Element
          const tag = child.tagName.toLowerCase()
          if (tag === 'script' || tag === 'style' || hidden(child)) return
          if (!includeSrOnly && isSrOnly(child)) return
          for (const grand of child.childNodes) walk(grand)
        }
        walk(el)
        return parts.join(' ').replace(/\s+/g, ' ').trim()
      }

      const controls: { tag: string; visibleText: string; accessibleName: string }[] = []
      for (const el of root.querySelectorAll(selector)) {
        if (hidden(el) || el.closest('[hidden], [aria-hidden="true"], [inert]')) continue
        const visibleText = extractText(el, false)
        if (!visibleText) continue

        const labelledBy = el.getAttribute('aria-labelledby')
        let accessibleName = ''
        if (labelledBy) {
          accessibleName = labelledBy
            .trim()
            .split(/\s+/)
            .map(id => document.getElementById(id)?.textContent?.trim() ?? '')
            .filter(Boolean)
            .join(' ')
        }
        if (!accessibleName) accessibleName = el.getAttribute('aria-label')?.trim() ?? ''
        if (!accessibleName) accessibleName = extractText(el, true)
        if (!accessibleName) accessibleName = el.getAttribute('title')?.trim() ?? ''

        controls.push({
          tag: el.tagName.toLowerCase(),
          visibleText,
          accessibleName,
        })
      }
      return controls
    }, controlSelector)

    const violations = items
      .map(item => ({ ...item, check: checkLabelInName(item.visibleText, item.accessibleName) }))
      .filter(item => !item.check.matches && !exceptions.has(slug) && !exceptions.has(`${slug}:${item.visibleText}`))
      .map(item => ({
        tag: item.tag,
        visibleText: item.visibleText,
        accessibleName: item.accessibleName,
      }))

    expect(violations, `Label-in-name mismatches on #${slug}`).toEqual([])
  })
}
