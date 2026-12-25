import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

/**
 * Item 736: Memory check — open and close every overlay component 100 times.
 *
 * Overlay components are discovered dynamically from `playground/src/registry.ts`
 * so newly added overlays are covered automatically without editing this spec.
 *
 * NOTE: Written for Chromium E2E runs; do not run locally without owner permission.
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

async function cycleOverlayOnce(page: Page): Promise<boolean> {
  const trigger = page.locator('.preview__mount button').first()
  if ((await trigger.count()) === 0) return false
  await trigger.click()
  await page.keyboard.press('Escape')
  const openCloseBtn = page.locator('dialog[open] [data-dialog-close], [popover]:popover-open [data-dialog-close]').first()
  if (await openCloseBtn.isVisible().catch(() => false)) {
    await openCloseBtn.click()
  }
  return true
}

const overlaySlugs = await discoverOverlaySlugs()

test.describe('overlay 100x open/close memory check', () => {
  for (const slug of overlaySlugs) {
    test(`${slug} does not leak DOM nodes, listeners, or heap across 100 open/close cycles`, async ({ page }) => {
      await page.goto(`/#${slug}`)
      await page.locator('.preview__mount').waitFor({ state: 'visible' })

      // Warm up JIT and lazy styles with 10 cycles before taking baseline.
      let cycled = false
      for (let i = 0; i < 10; i++) {
        cycled = (await cycleOverlayOnce(page)) || cycled
      }
      test.skip(!cycled, `${slug} preview has no interactive button trigger to cycle`)

      const before = await readMemorySnapshot(page)

      for (let i = 0; i < 100; i++) {
        await cycleOverlayOnce(page)
      }

      const after = await readMemorySnapshot(page)
      const nodesDelta = after.nodes - before.nodes
      const listenersDelta = after.jsEventListeners - before.jsEventListeners
      const heapDeltaBytes = after.jsHeapUsedBytes - before.jsHeapUsedBytes

      expect(nodesDelta, `${slug} leaked DOM nodes`).toBeLessThanOrEqual(15)
      expect(listenersDelta, `${slug} leaked JS event listeners`).toBeLessThanOrEqual(10)
      expect(heapDeltaBytes, `${slug} grew heap excessively after GC`).toBeLessThan(3 * 1024 * 1024)

      const remainingOpen = await page.locator('dialog[open], [popover]:popover-open').count()
      expect(remainingOpen, `${slug} left an overlay open`).toBe(0)
    })
  }
})
