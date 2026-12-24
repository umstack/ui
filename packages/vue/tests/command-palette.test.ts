import { createApp, h, nextTick, reactive, shallowRef } from 'vue'
import { expect, it } from 'vitest'
import { commandPaletteContract } from '../../core/test-support/command-palette-contract.js'
import { CommandPalette } from '../src/command-palette.js'

commandPaletteContract('Vue', (host, initial) => {
  const props = shallowRef(initial)
  const app = createApp({ render: () => h(CommandPalette, props.value) })
  app.mount(host)
  return {
    update: async next => {
      props.value = next
      await nextTick()
    },
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
})

it('follows items edited in place and renders the icon slot', async () => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
  const host = document.createElement('div')
  document.body.append(host)
  const items = reactive([{ value: 'a', label: 'One' }])
  const app = createApp({
    render: () => h(CommandPalette, { items, defaultOpen: true }, { icon: ({ item }: { item: { value: string } }) => `icon-${item.value}` }),
  })
  app.mount(host)
  await nextTick()
  await nextTick()
  items[0]!.label = 'Renamed'
  await nextTick()
  const option = host.querySelector('[role="option"]')!
  expect(option.querySelector('.command-palette-label')!.textContent).toBe('Renamed')
  expect(option.querySelector('.command-palette-icon')!.textContent!.trim()).toBe('icon-a')
  app.unmount()
  host.remove()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})
