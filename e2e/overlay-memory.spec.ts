import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

/**
 * Opens and closes every overlay of the playground 100 times in a real browser and compares nodes, listeners and
 * memory. The faster check of all seven adapters is `packages/core/test-support/overlay-memory-contract.ts`.
 */

interface RegistryEntry {
  name: string
  slug: string
  category: string
}

async function discoverOverlaySlugs(): Promise<string[]> {
  const registryPath = resolve(import.meta.dirname, '../playground/src/registry.ts')
  const source = readFileSync(registryPath, 'utf8')
  const mod = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`)
  const entries = (mod.registry ?? []) as RegistryEntry[]
  return entries.filter(entry => entry.category === 'Overlay').map(entry => entry.slug)
}

async function readMemorySnapshot(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send('HeapProfiler.enable')
    await cdp.send('HeapProfiler.collectGarbage')
    await cdp.send('Performance.enable')
    const { metrics } = await cdp.send('Performance.getMetrics')
    const byName = new Map(metrics.map(m => [m.name, m.value]))
    return {
      jsHeapUsedBytes: byName.get('JSHeapUsedSize') ?? 0,
      nodes: byName.get('Nodes') ?? 0,
      jsEventListeners: byName.get('JSEventListeners') ?? 0,
    }
  } finally {
    await cdp.detach()
  }
}

/** What opens each overlay. The first button of a preview is the link to its section, so name the right one. */
const triggers: Record<string, string> = {
  modal: '[data-modal="modal-default"]',
  drawer: '[data-drawer="drawer-right"]',
  'alert-dialog': '#web-alert-open',
  'command-palette': '[data-palette="palette-default"]',
  'product-tour': '#tour-start .btn',
  'feature-hint': '#hint-show .btn',
  popover: 'um-popover button',
  tooltip: 'um-tooltip .btn',
  dropdown: 'um-dropdown button',
}

async function cycle(page: Page, slug: string) {
  const trigger = page.locator('.preview__mount').locator(triggers[slug]!).first()
  const open = page.locator('dialog[open], :popover-open')
  if (slug === 'tooltip') await trigger.focus()
  else await trigger.click()
  // Without this, a check that opens nothing would find no leak.
  await expect(open.first()).toBeVisible()

  if (slug === 'tooltip') await trigger.blur()
  else if (slug === 'alert-dialog') await open.locator('[data-dialog-close]').first().click()
  else await page.keyboard.press('Escape')
  await expect(open).toHaveCount(0)
}

const overlaySlugs = await discoverOverlaySlugs()

test('every overlay of the catalog is in this check', () => {
  expect(Object.keys(triggers).sort()).toEqual([...overlaySlugs].sort())
})

test.describe('overlays opened and closed 100 times', () => {
  for (const slug of Object.keys(triggers)) {
    test(`${slug} leaves nothing behind`, async ({ page }) => {
      test.setTimeout(120_000)
      await page.goto(`/#${slug}`)
      await page.locator('.preview__mount').locator(triggers[slug]!).first().waitFor()

      // The first uses compile code and load styles.
      for (let turn = 0; turn < 10; turn++) await cycle(page, slug)
      const before = await readMemorySnapshot(page)
      for (let turn = 0; turn < 100; turn++) await cycle(page, slug)
      const after = await readMemorySnapshot(page)

      expect(after.nodes - before.nodes, 'nodes that stayed').toBeLessThanOrEqual(15)
      expect(after.jsEventListeners - before.jsEventListeners, 'listeners that stayed').toBeLessThanOrEqual(10)
      expect(after.jsHeapUsedBytes - before.jsHeapUsedBytes, 'memory that stayed').toBeLessThan(3 * 1024 * 1024)
    })
  }
})
