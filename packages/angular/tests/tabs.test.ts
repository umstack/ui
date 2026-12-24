import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it } from 'vitest'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '../dist/tabs.js'

const cleanups: Array<() => void> = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function renderHost(component: new () => unknown) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()
  return { app, host, ref }
}

it('scopes generated tab and panel IDs per UmTabs instance, encodes keys, and preserves author-provided IDs', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmTabs, UmTabList, UmTab, UmTabPanel],
    template: `
      <um-tabs>
        <um-tab-list ariaLabel="First group">
          <um-tab tabId="summary" [selected]="true">Summary</um-tab>
          <um-tab tabId="plan details/2026" [selected]="false">Details</um-tab>
        </um-tab-list>
        <um-tab-panel tabId="summary" [hidden]="false">First summary</um-tab-panel>
        <um-tab-panel tabId="plan details/2026" [hidden]="true">First details</um-tab-panel>
      </um-tabs>
      <um-tabs>
        <um-tab-list ariaLabel="Second group">
          <um-tab tabId="summary" [selected]="true">Summary</um-tab>
          <um-tab tabId="plan details/2026" [selected]="false">Details</um-tab>
        </um-tab-list>
        <um-tab-panel tabId="summary" [hidden]="false">Second summary</um-tab-panel>
        <um-tab-panel tabId="plan details/2026" [hidden]="true">Second details</um-tab-panel>
      </um-tabs>
      <um-tabs id="billing">
        <um-tab-list ariaLabel="Billing group">
          <um-tab tabId="summary" [selected]="true">Summary</um-tab>
        </um-tab-list>
        <um-tab-panel tabId="summary" [hidden]="false">Billing summary</um-tab-panel>
      </um-tabs>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const roots = host.querySelectorAll<HTMLDivElement>('.tabs')
  expect(roots[2]?.id).toBe('billing')

  const allWithId = [...host.querySelectorAll<HTMLElement>('[id]')]
  const ids = allWithId.map(el => el.id)
  expect(new Set(ids).size).toBe(ids.length)

  for (const group of roots) {
    const tabs = [...group.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const panels = [...group.querySelectorAll<HTMLDivElement>('[role="tabpanel"]')]
    expect(tabs.length).toBeGreaterThan(0)
    for (const tab of tabs) {
      const panel = panels.find(p => p.dataset.key === tab.dataset.key)!
      expect(tab.id).not.toBe('')
      expect(panel.id).not.toBe('')
      expect(tab.id).not.toContain(' ')
      expect(panel.id).not.toContain(' ')
      expect(tab.getAttribute('aria-controls')).toBe(panel.id)
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
    }
  }
  const billingTab = roots[2]!.querySelector<HTMLButtonElement>('[role="tab"]')!
  const billingPanel = roots[2]!.querySelector<HTMLDivElement>('[role="tabpanel"]')!
  expect(billingTab.id).toBe('billing-tab-summary')
  expect(billingPanel.id).toBe('billing-panel-summary')
})
