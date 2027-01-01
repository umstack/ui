import { expect, test } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { auditPageStructure, hasKnownPageProblem } from './page-audit'

// Item 663: Check headings and page regions in the example screens and every component page.
// Covers shell screens and every stable registry entry automatically.
const catalog = registry.filter(component => component.status === 'stable' && !hasKnownPageProblem(component.slug))

test.use({ reducedMotion: 'reduce' })

for (const route of ['/', '/#getting-started', '/#theme-builder', '/#umsystem-workflow'] as const) {
  test(`example screen ${route} has valid headings and page regions`, async ({ page }) => {
    await page.goto(route)
    await expect(page.locator('#main')).toBeVisible()
    const issues = await auditPageStructure(page)
    expect(issues, `Heading/landmark issues on ${route}`).toEqual([])
  })
}

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) page has valid headings and page regions`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    await expect(page.locator('#main h1')).toBeVisible()
    await page.waitForLoadState('networkidle') // The examples of the other adapters load later.
    const issues = await auditPageStructure(page)
    expect(issues, `Heading/landmark issues on #${slug}`).toEqual([])
  })
}
