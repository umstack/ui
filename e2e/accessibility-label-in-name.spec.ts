import { expect, test } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { auditSpokenNames, hasKnownPageProblem } from './page-audit'

// Item 656: Check that visible text is part of the spoken accessible name (WCAG 2.1 SC 2.5.3).
// Covers every stable component from the registry automatically.
const catalog = registry.filter(component => component.status === 'stable' && !hasKnownPageProblem(component.slug))

test.use({ reducedMotion: 'reduce' })

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) preserves visible labels inside spoken accessible names`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    const preview = page.locator('.preview__mount')
    await expect(preview).toBeVisible()
    await expect.poll(() => preview.evaluate(node => node.childElementCount > 0 && node.getBoundingClientRect().height > 0)).toBe(true)
    expect(await auditSpokenNames(page), `Label-in-name mismatches on #${slug}`).toEqual([])
  })
}
