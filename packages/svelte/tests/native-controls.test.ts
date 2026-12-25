import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, onTestFinished } from 'vitest'
import { installTopLayer } from '../../core/test-support/top-layer.js'
import Alert from '../src/Alert.svelte'
import ToastRegion from '../src/ToastRegion.svelte'

afterEach(() => document.body.replaceChildren())

it('uses native manual popover on ToastRegion and inert on dismissing Alert', async () => {
  onTestFinished(installTopLayer())
  const container = document.createElement('div')
  document.body.append(container)
  const regionApp = mount(ToastRegion, { target: container, props: { placement: 'top-right' } })
  const alertApp = mount(Alert, { target: container, props: { dismissible: true } })
  flushSync()

  const region = container.querySelector<HTMLElement>('.toast-region')!
  expect(region.getAttribute('popover')).toBe('manual')
  expect(region.getAttribute('role')).toBe('region')
  expect(region.getAttribute('aria-label')).toBe('Notifications')

  const alert = container.querySelector<HTMLElement>('.alert')!
  expect(alert.inert).toBeFalsy()
  alert.querySelector<HTMLButtonElement>('.alert-close')!.click()
  flushSync()
  expect(alert.inert).toBe(true)

  await unmount(regionApp)
  await unmount(alertApp)
})
