import { createApp, h, nextTick } from 'vue'
import { afterEach, expect, it, onTestFinished } from 'vitest'
import { installTopLayer } from '../../core/test-support/top-layer.js'
import Alert from '../src/Alert.vue'
import Popover from '../src/Popover.vue'
import TabPanel from '../src/TabPanel.vue'
import Toast from '../src/Toast.vue'
import ToastRegion from '../src/ToastRegion.vue'

afterEach(() => document.body.replaceChildren())

it('uses native manual popover on ToastRegion, auto popover on uncontrolled Popover, hidden on TabPanel, and inert on dismissing Alert', async () => {
  onTestFinished(installTopLayer())
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h('div', [
      h(ToastRegion, { placement: 'top-right' }, () => h(Toast, null, () => 'Hello')),
      h(Popover, null, { trigger: () => 'Info', default: () => 'Body' }),
      h(TabPanel, { tabId: 'one', hidden: true }, () => 'Hidden panel'),
      h(Alert, { dismissible: true }, () => 'Notice'),
    ]),
  })
  app.mount(container)
  await nextTick()

  const region = container.querySelector<HTMLElement>('.toast-region')!
  expect(region.getAttribute('popover')).toBe('manual')
  expect(region.getAttribute('role')).toBe('region')
  expect(region.getAttribute('aria-label')).toBe('Notifications')

  const popover = container.querySelector<HTMLElement>('.popover')!
  const trigger = container.querySelector<HTMLButtonElement>('.popover-trigger')!
  expect(popover.getAttribute('popover')).toBe('auto')
  expect(trigger.getAttribute('popovertarget')).toBe(popover.id)

  const panel = container.querySelector<HTMLElement>('.tab-panel')!
  expect(panel.hidden).toBe(true)

  const alert = container.querySelector<HTMLElement>('.alert')!
  expect(alert.hasAttribute('inert')).toBe(false)
  alert.querySelector<HTMLButtonElement>('.alert-close')!.click()
  await nextTick()
  expect(alert.hasAttribute('inert')).toBe(true)

  app.unmount()
})
