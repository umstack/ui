import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it } from 'vitest'
import TabsHarness from './TabsHarness.svelte'

let cleanup = async () => {}
afterEach(async () => { await cleanup(); document.body.replaceChildren() })

function render(mode: 'groups' | 'standalone' = 'groups') {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(TabsHarness, { target: container, props: { mode } })
  flushSync()
  cleanup = () => unmount(app)
  return container
}

it('scopes generated tab and panel IDs per Tabs instance, encodes keys, and preserves author-provided IDs', () => {
  const container = render('groups')
  const roots = container.querySelectorAll<HTMLDivElement>('.tabs')
  expect(roots[2]?.id).toBe('billing')

  const ids = [...container.querySelectorAll<HTMLElement>('[id]')].map(el => el.id)
  expect(new Set(ids).size).toBe(ids.length)

  for (const group of roots) {
    const tabs = [...group.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const panels = [...group.querySelectorAll<HTMLDivElement>('[role="tabpanel"]')]
    expect(tabs.length).toBeGreaterThan(0)
    for (const tab of tabs) {
      const panel = panels.find(p => p.dataset.key === tab.dataset.key)!
      expect(tab.id).not.toBe('')
      expect(panel.id).not.toBe('')
      expect(tab.getAttribute('aria-controls')).toBe(panel.id)
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
    }
  }

  const firstSpecialTab = roots[0]!.querySelector<HTMLButtonElement>('[data-key="a/b c"]')!
  expect(firstSpecialTab.id.endsWith(`-tab-${encodeURIComponent('a/b c')}`)).toBe(true)

  const billingTab = roots[2]!.querySelector<HTMLButtonElement>('[role="tab"]')!
  const billingPanel = roots[2]!.querySelector<HTMLDivElement>('[role="tabpanel"]')!
  expect(billingTab.id).toBe('billing-tab-summary')
  expect(billingPanel.id).toBe('billing-panel-summary')
})

it('encodes keys when Tab and TabPanel are rendered outside Tabs', () => {
  const container = render('standalone')
  const tab = container.querySelector<HTMLButtonElement>('[role="tab"]')!
  const panel = container.querySelector<HTMLDivElement>('[role="tabpanel"]')!
  const encoded = encodeURIComponent('a/b c')
  expect(tab.id).toBe(`tab-${encoded}`)
  expect(panel.id).toBe(`panel-${encoded}`)
  expect(tab.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
})
