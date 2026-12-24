import { createApp, h, type VNode } from 'vue'
import { afterEach, expect, it } from 'vitest'
import Tab from '../src/Tab.vue'
import TabList from '../src/TabList.vue'
import TabPanel from '../src/TabPanel.vue'
import Tabs from '../src/Tabs.vue'

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })

function mount(render: () => VNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render })
  app.mount(container)
  cleanup = () => app.unmount()
  return container
}

it('scopes generated tab and panel IDs per Tabs instance, encodes keys, and preserves author-provided IDs', () => {
  const container = mount(() => h('div', [
    h(Tabs, {}, {
      default: () => [
        h(TabList, { ariaLabel: 'First group' }, {
          default: () => [
            h(Tab, { tabId: 'summary', selected: true }, { default: () => 'Summary' }),
            h(Tab, { tabId: 'a/b c' }, { default: () => 'Special' }),
          ],
        }),
        h(TabPanel, { tabId: 'summary' }, { default: () => 'First summary' }),
        h(TabPanel, { tabId: 'a/b c', hidden: true }, { default: () => 'First special' }),
      ],
    }),
    h(Tabs, {}, {
      default: () => [
        h(TabList, { ariaLabel: 'Second group' }, {
          default: () => [
            h(Tab, { tabId: 'summary', selected: true }, { default: () => 'Summary' }),
            h(Tab, { tabId: 'a/b c' }, { default: () => 'Special' }),
          ],
        }),
        h(TabPanel, { tabId: 'summary' }, { default: () => 'Second summary' }),
        h(TabPanel, { tabId: 'a/b c', hidden: true }, { default: () => 'Second special' }),
      ],
    }),
    h(Tabs, { id: 'billing' }, {
      default: () => [
        h(TabList, { ariaLabel: 'Billing group' }, {
          default: () => [h(Tab, { tabId: 'summary', selected: true }, { default: () => 'Summary' })],
        }),
        h(TabPanel, { tabId: 'summary' }, { default: () => 'Billing summary' }),
      ],
    }),
  ]))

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
  const container = mount(() => h('div', [
    h(Tab, { tabId: 'a/b c', selected: true }, { default: () => 'Standalone' }),
    h(TabPanel, { tabId: 'a/b c' }, { default: () => 'Standalone panel' }),
  ]))
  const tab = container.querySelector<HTMLButtonElement>('[role="tab"]')!
  const panel = container.querySelector<HTMLDivElement>('[role="tabpanel"]')!
  const encoded = encodeURIComponent('a/b c')
  expect(tab.id).toBe(`tab-${encoded}`)
  expect(panel.id).toBe(`panel-${encoded}`)
  expect(tab.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
})
