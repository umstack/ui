import { flushSync, mount, tick, unmount } from 'svelte'
import { afterEach, describe, it, vi } from 'vitest'
import { AutocompleteState } from '@umstack/core'
import Harness from './BenchHarness.svelte'

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!
}

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    value: `item-${i}`,
    label: `Option ${i} alpha`,
  }))
}

function trackListeners() {
  let added = 0
  let removed = 0
  let globalAdded = 0
  let globalRemoved = 0
  let observersCreated = 0
  let observersDisconnected = 0

  const origAdd = EventTarget.prototype.addEventListener
  const origRemove = EventTarget.prototype.removeEventListener
  const OrigMO = globalThis.MutationObserver

  EventTarget.prototype.addEventListener = function (this: EventTarget, ...args: Parameters<typeof origAdd>) {
    added++
    if (this === window || this === document) globalAdded++
    return origAdd.apply(this, args)
  }
  EventTarget.prototype.removeEventListener = function (this: EventTarget, ...args: Parameters<typeof origRemove>) {
    removed++
    if (this === window || this === document) globalRemoved++
    return origRemove.apply(this, args)
  }
  class TrackedMO extends OrigMO {
    constructor(cb: MutationCallback) {
      super(cb)
      observersCreated++
    }
    override disconnect() {
      observersDisconnected++
      super.disconnect()
    }
  }
  globalThis.MutationObserver = TrackedMO

  return {
    snapshot: () => ({ added, removed, globalAdded, globalRemoved, observersCreated, observersDisconnected }),
    restore: () => {
      EventTarget.prototype.addEventListener = origAdd
      EventTarget.prototype.removeEventListener = origRemove
      globalThis.MutationObserver = OrigMO
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

if (!HTMLElement.prototype.showPopover) {
  const openPopovers = new WeakSet<Element>()
  const origMatches = Element.prototype.matches
  Element.prototype.matches = function (selector: string) {
    if (selector === ':popover-open') return openPopovers.has(this)
    return origMatches.call(this, selector)
  }
  HTMLElement.prototype.showPopover = function () {
    openPopovers.add(this)
  }
  HTMLElement.prototype.hidePopover = function () {
    openPopovers.delete(this)
  }
}

describe('Svelte baseline/after measurements', () => {
  it('measures 500 instances mount, update, listeners, observers, and autocomplete', async () => {
    const results: Record<string, unknown> = {}

    // 1. 500 Buttons mount
    const btnMount: number[] = []
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const t0 = performance.now()
      const app = mount(Harness, { target: container, props: { mode: 'buttons500', disabled: false } })
      flushSync()
      const t1 = performance.now()
      if (run > 0) btnMount.push(t1 - t0)
      await unmount(app)
      container.remove()
    }
    results.button500 = { mountMs: Number(median(btnMount).toFixed(2)) }

    // 2. 500 Tooltips mount + global listeners
    const ttMount: number[] = []
    let ttListeners: ReturnType<ReturnType<typeof trackListeners>['snapshot']> | undefined
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = run === 3 ? trackListeners() : undefined
      const t0 = performance.now()
      const app = mount(Harness, { target: container, props: { mode: 'tooltips500' } })
      flushSync()
      const t1 = performance.now()
      if (run > 0) ttMount.push(t1 - t0)
      if (tracker) ttListeners = tracker.snapshot()
      await unmount(app)
      if (tracker) {
        const after = tracker.snapshot()
        ttListeners = { ...ttListeners!, removed: after.removed, globalRemoved: after.globalRemoved }
        tracker.restore()
      }
      container.remove()
    }
    results.tooltip500 = { mountMs: Number(median(ttMount).toFixed(2)), listeners: ttListeners }

    // 3. 500 Selects mount (20 options each)
    const selectOptions = makeItems(20)
    const selMount: number[] = []
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const t0 = performance.now()
      const app = mount(Harness, { target: container, props: { mode: 'selects500', selectOptions } })
      flushSync()
      const t1 = performance.now()
      if (run > 0) selMount.push(t1 - t0)
      await unmount(app)
      container.remove()
    }
    results.select500 = { mountMs: Number(median(selMount).toFixed(2)) }

    // 4. CheckboxGroup 50 children
    {
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = trackListeners()
      let childSyncWrites = 0
      const origSetCustomValidity = HTMLInputElement.prototype.setCustomValidity
      HTMLInputElement.prototype.setCustomValidity = function (msg: string) {
        childSyncWrites++
        return origSetCustomValidity.call(this, msg)
      }
      const app = mount(Harness, { target: container, props: { mode: 'checkboxGroup50' } })
      flushSync()
      const mountListeners = tracker.snapshot()
      childSyncWrites = 0
      const inputs = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      const t0 = performance.now()
      inputs[1]!.click()
      flushSync()
      await tick()
      const t1 = performance.now()
      HTMLInputElement.prototype.setCustomValidity = origSetCustomValidity
      tracker.restore()
      results.checkboxGroup50 = {
        toggleMs: Number((t1 - t0).toFixed(2)),
        childSyncWrites,
        observersCreated: mountListeners.observersCreated,
        listenersAdded: mountListeners.added,
      }
      await unmount(app)
      container.remove()
    }

    // 5. RadioGroup 50 children
    {
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = trackListeners()
      const app = mount(Harness, { target: container, props: { mode: 'radioGroup50' } })
      flushSync()
      const mountListeners = tracker.snapshot()
      const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
      const t0 = performance.now()
      inputs[1]!.checked = true
      inputs[1]!.dispatchEvent(new Event('change', { bubbles: true }))
      flushSync()
      const t1 = performance.now()
      tracker.restore()
      results.radioGroup50 = {
        selectMs: Number((t1 - t0).toFixed(2)),
        listenersAdded: mountListeners.added,
        hasSharedName: Boolean(inputs[0]!.name && inputs[0]!.name === inputs[1]!.name),
      }
      await unmount(app)
      container.remove()
    }

    // 6. Accordion 50 items
    {
      const container = document.createElement('div')
      document.body.append(container)
      const app = mount(Harness, { target: container, props: { mode: 'accordion50' } })
      flushSync()
      const details = container.querySelectorAll<HTMLDetailsElement>('details')
      const t0 = performance.now()
      details[1]!.open = true
      details[1]!.dispatchEvent(new Event('toggle'))
      flushSync()
      const t1 = performance.now()
      results.accordion50 = {
        toggleMs: Number((t1 - t0).toFixed(2)),
        firstStillOpen: details[0]!.open,
        hasNativeName: Boolean(details[0]!.getAttribute('name')),
      }
      await unmount(app)
      container.remove()
    }

    // 7. Autocomplete 1,000 and 10,000 options
    for (const count of [1000, 10000]) {
      const items = makeItems(count)
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = trackListeners()
      const tMount0 = performance.now()
      const app = mount(Harness, { target: container, props: { mode: 'autocomplete', items } })
      flushSync()
      const tMount1 = performance.now()
      const afterMount = tracker.snapshot()
      tracker.restore()

      const input = container.querySelector<HTMLInputElement>('input')!
      input.focus()
      flushSync()

      const lowerSpy = vi.spyOn(String.prototype, 'toLowerCase')
      const tKey0 = performance.now()
      input.value = 'option 99'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()
      const tKey1 = performance.now()
      const key1Calls = lowerSpy.mock.calls.length

      lowerSpy.mockClear()
      const tKey2 = performance.now()
      input.value = 'option 999'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()
      const tKey3 = performance.now()
      const key2Calls = lowerSpy.mock.calls.length
      lowerSpy.mockRestore()

      // ArrowDown on full list
      input.value = ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()
      const tNav0 = performance.now()
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      flushSync()
      const tNav1 = performance.now()

      results[`autocomplete_${count}`] = {
        mountMs: Number((tMount1 - tMount0).toFixed(2)),
        listenersAdded: afterMount.added,
        keystroke1Ms: Number((tKey1 - tKey0).toFixed(2)),
        keystroke1ToLowerCalls: key1Calls,
        keystroke2Ms: Number((tKey3 - tKey2).toFixed(2)),
        keystroke2ToLowerCalls: key2Calls,
        arrowDownMs: Number((tNav1 - tNav0).toFixed(2)),
      }
      await unmount(app)
      container.remove()
    }

    // 8. MultiAutocomplete 1,000 and 10,000 options
    for (const count of [1000, 10000]) {
      const items = makeItems(count)
      const container = document.createElement('div')
      document.body.append(container)
      const syncSpy = vi.spyOn(AutocompleteState.prototype, 'sync')
      const tMount0 = performance.now()
      const app = mount(Harness, { target: container, props: { mode: 'multiAutocomplete', items } })
      flushSync()
      const tMount1 = performance.now()

      const input = container.querySelector<HTMLInputElement>('input.autocomplete-input')!
      input.focus()
      flushSync()

      syncSpy.mockClear()
      const tKey0 = performance.now()
      input.value = 'Option 99'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()
      const tKey1 = performance.now()
      const syncCallsPerKeystroke = syncSpy.mock.calls.length
      syncSpy.mockRestore()

      results[`multiAutocomplete_${count}`] = {
        mountMs: Number((tMount1 - tMount0).toFixed(2)),
        keystrokeMs: Number((tKey1 - tKey0).toFixed(2)),
        syncCallsPerKeystroke,
      }
      await unmount(app)
      container.remove()
    }

    console.log('SVELTE_BENCH_RESULTS=' + JSON.stringify(results, null, 2))
  })
})
