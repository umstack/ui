import { expect, test } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { loadAccessibilityExceptions, TEXT_SPACING_CSS } from './accessibility-checks'

// Item 652: Check wider letter, word, line, and paragraph spacing (WCAG 2.1 SC 1.4.12).
// Covers every stable component from the registry automatically.
const catalog = registry.filter(component => component.status === 'stable')
const exceptions = new Set(loadAccessibilityExceptions().textSpacing.map(entry => entry.target))

test.use({
  reducedMotion: 'reduce',
  viewport: { width: 1280, height: 800 },
})

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) preserves readable text under WCAG 1.4.12 text spacing`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    const preview = page.locator('.preview__mount')
    await expect(preview).toBeVisible()
    await expect.poll(() => preview.evaluate(node => node.childElementCount > 0 && node.getBoundingClientRect().height > 0)).toBe(true)

    await page.addStyleTag({ content: TEXT_SPACING_CSS })

    const findings = await page.evaluate(() => {
      const mount = document.querySelector<HTMLElement>('.preview__mount')!
      const clipped: { tag: string; className: string; text: string; scrollW: number; clientW: number; scrollH: number; clientH: number }[] = []

      for (const node of mount.querySelectorAll<HTMLElement>('*')) {
        const style = getComputedStyle(node)
        if (style.display === 'none' || style.visibility === 'hidden') continue
        if (node.closest('[hidden], [aria-hidden="true"]')) continue
        // Ignore screen-reader-only regions and explicitly truncated single-line ellipsis containers.
        if (style.clipPath.includes('50%') || style.textOverflow === 'ellipsis') continue

        const hasDirectText = Array.from(node.childNodes).some(
          child => child.nodeType === Node.TEXT_NODE && (child.textContent?.trim().length ?? 0) > 0,
        )
        if (!hasDirectText) continue

        const clipsY = style.overflowY === 'hidden' || style.overflowY === 'clip'
        const clipsX = style.overflowX === 'hidden' || style.overflowX === 'clip'
        if ((clipsY && node.scrollHeight > node.clientHeight + 2) || (clipsX && node.scrollWidth > node.clientWidth + 2)) {
          clipped.push({
            tag: node.tagName.toLowerCase(),
            className: typeof node.className === 'string' ? node.className : '',
            text: (node.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60),
            scrollW: Math.round(node.scrollWidth),
            clientW: Math.round(node.clientWidth),
            scrollH: Math.round(node.scrollHeight),
            clientH: Math.round(node.clientHeight),
          })
        }
      }

      const pageOverflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth - 1)
      return { clipped, pageOverflow }
    })

    const unexcepted = findings.clipped.filter(item =>
      !exceptions.has(slug) && !exceptions.has(`${slug}:${item.className}`),
    )
    expect(findings.pageOverflow, `Horizontal overflow after text spacing on #${slug}`).toBe(0)
    expect(unexcepted, `Clipped text after WCAG 1.4.12 text spacing on #${slug}`).toEqual([])
  })
}
