import { expect, test, type Page } from '@playwright/test'
import { registry } from '../playground/src/registry'
import { loadAccessibilityExceptions } from './accessibility-checks'

// Item 663: Check headings and page regions in the example screens and every component page.
// Covers shell screens and every stable registry entry automatically.
const catalog = registry.filter(component => component.status === 'stable')
const exceptions = new Set(loadAccessibilityExceptions().headingsAndRegions.map(entry => entry.target))

test.use({ reducedMotion: 'reduce' })

async function auditScreenStructure(page: Page) {
  return page.evaluate(() => {
    const sectioning = 'article, aside, main, nav, section'
    const isHidden = (el: Element): boolean => {
      let cur: Element | null = el
      while (cur) {
        const style = getComputedStyle(cur)
        if (cur.hasAttribute('hidden') || cur.getAttribute('aria-hidden') === 'true' || (cur as HTMLElement).inert || style.display === 'none' || style.visibility === 'hidden') {
          return true
        }
        cur = cur.parentElement
      }
      return false
    }

    const issues: string[] = []
    const headingNodes = document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')
    let h1Count = 0
    let prev = 0
    for (const node of headingNodes) {
      if (isHidden(node)) continue
      const tag = node.tagName.toLowerCase()
      const level = tag.length === 2 && tag.startsWith('h') ? Number(tag[1]) : Number(node.getAttribute('aria-level') ?? 2)
      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (!text) issues.push(`Empty heading <${tag}>`)
      if (level === 1) h1Count++
      if (prev > 0 && level > prev + 1) issues.push(`Skipped heading level h${prev} -> h${level} ("${text}")`)
      prev = level
    }
    if (h1Count !== 1) issues.push(`Expected 1 visible <h1>, found ${h1Count}`)

    const landmarkLabel = (el: Element): string => {
      const labelledBy = el.getAttribute('aria-labelledby')
      if (labelledBy) {
        const text = labelledBy
          .trim()
          .split(/\s+/)
          .map(id => document.getElementById(id)?.textContent?.trim() ?? '')
          .filter(Boolean)
          .join(' ')
        if (text) return text
      }
      return el.getAttribute('aria-label')?.trim() ?? ''
    }

    const byRole = new Map<string, string[]>()
    let mainCount = 0
    const landmarkNodes = document.querySelectorAll('main, nav, header, footer, aside, section, search, [role="main"], [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"], [role="search"], [role="region"]')
    for (const node of landmarkNodes) {
      if (isHidden(node)) continue
      const explicit = node.getAttribute('role')?.trim().toLowerCase()
      if (explicit === 'none' || explicit === 'presentation') continue
      const tag = node.tagName.toLowerCase()
      let role: string | null = null
      if (explicit && ['main', 'navigation', 'banner', 'contentinfo', 'complementary', 'search', 'region'].includes(explicit)) {
        role = explicit
      } else if (tag === 'main') role = 'main'
      else if (tag === 'nav') role = 'navigation'
      else if (tag === 'aside') role = 'complementary'
      else if (tag === 'search') role = 'search'
      else if (tag === 'header' && !node.closest(sectioning)) role = 'banner'
      else if (tag === 'footer' && !node.closest(sectioning)) role = 'contentinfo'
      else if (tag === 'section' && landmarkLabel(node)) role = 'region'
      if (!role) continue

      const label = landmarkLabel(node)
      const list = byRole.get(role)
      if (list) list.push(label)
      else byRole.set(role, [label])

      if (role === 'main') {
        mainCount++
        if (node.parentElement?.closest(sectioning)) issues.push('<main> is nested inside another landmark/sectioning element')
      }
    }

    if (mainCount !== 1) issues.push(`Expected 1 visible <main>, found ${mainCount}`)
    for (const [role, labels] of byRole) {
      if (labels.length < 2) continue
      const seen = new Set<string>()
      for (const label of labels) {
        const key = label.toLowerCase()
        if (!key) issues.push(`Multiple "${role}" landmarks (${labels.length}) include an unlabeled landmark`)
        else if (seen.has(key)) issues.push(`Duplicate "${role}" landmark label "${label}"`)
        else seen.add(key)
      }
    }

    return issues
  })
}

for (const route of ['/', '/#getting-started', '/#theme-builder', '/#umsystem-workflow'] as const) {
  test(`example screen ${route} has valid headings and page regions`, async ({ page }) => {
    await page.goto(route)
    await expect(page.locator('#main')).toBeVisible()
    const issues = await auditScreenStructure(page)
    expect(issues, `Heading/landmark issues on ${route}`).toEqual([])
  })
}

for (const { slug, name } of catalog) {
  test(`${name} (#${slug}) page has valid headings and page regions`, async ({ page }) => {
    await page.goto(`/#${slug}`)
    await expect(page.locator('#main h1')).toBeVisible()
    const issues = (await auditScreenStructure(page)).filter(() => !exceptions.has(slug))
    expect(issues, `Heading/landmark issues on #${slug}`).toEqual([])
  })
}
