import { createApp, defineComponent, h, nextTick, onUpdated, ref, shallowRef } from 'vue'
import { afterEach, describe, it, vi } from 'vitest'
import { AutocompleteState } from '@umstack/core'
import Button from '../src/Button.vue'
import Tooltip from '../src/Tooltip.vue'
import Checkbox from '../src/Checkbox.vue'
import CheckboxGroup from '../src/CheckboxGroup.vue'
import Radio from '../src/Radio.vue'
import RadioGroup from '../src/RadioGroup.vue'
import Tabs from '../src/Tabs.vue'
import TabList from '../src/TabList.vue'
import Tab from '../src/Tab.vue'
import TabPanel from '../src/TabPanel.vue'
import Accordion from '../src/Accordion.vue'
import AccordionItem from '../src/AccordionItem.vue'
import Select from '../src/Select.vue'
import Autocomplete from '../src/Autocomplete.vue'
import MultiAutocomplete from '../src/MultiAutocomplete.vue'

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

describe('Vue baseline/after measurements', () => {
  it('measures 500 instances mount, update, listeners, observers', async () => {
    const results: Record<string, unknown> = {}

    // 1. 500 Buttons mount + update
    const btnMount: number[] = []
    const btnUpdate: number[] = []
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const disabled = ref(false)
      const t0 = performance.now()
      const app = createApp({
        render: () => h('div', Array.from({ length: 500 }, (_, i) =>
          h(Button, { key: i, disabled: disabled.value }, () => `Btn ${i}`))),
      })
      app.mount(container)
      await nextTick()
      const t1 = performance.now()
      disabled.value = true
      await nextTick()
      const t2 = performance.now()
      if (run > 0) {
        btnMount.push(t1 - t0)
        btnUpdate.push(t2 - t1)
      }
      app.unmount()
      container.remove()
    }
    results.button500 = { mountMs: Number(median(btnMount).toFixed(2)), updateMs: Number(median(btnUpdate).toFixed(2)) }

    // 2. 500 Tooltips mount + listeners
    const ttMount: number[] = []
    let ttListeners: ReturnType<ReturnType<typeof trackListeners>['snapshot']> | undefined
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = run === 3 ? trackListeners() : undefined
      const t0 = performance.now()
      const app = createApp({
        render: () => h('div', Array.from({ length: 500 }, (_, i) =>
          h(Tooltip, { key: i, content: `Tip ${i}` }, () => h('button', { type: 'button' }, `T${i}`)))),
      })
      app.mount(container)
      await nextTick()
      const t1 = performance.now()
      if (run > 0) ttMount.push(t1 - t0)
      if (tracker) ttListeners = tracker.snapshot()
      app.unmount()
      if (tracker) {
        const after = tracker.snapshot()
        ttListeners = { ...ttListeners!, removed: after.removed, globalRemoved: after.globalRemoved }
        tracker.restore()
      }
      container.remove()
    }
    results.tooltip500 = { mountMs: Number(median(ttMount).toFixed(2)), listeners: ttListeners }

    // 3. 500 Select mount + update (with 20 options each)
    const selectOpts = makeItems(20)
    const selMount: number[] = []
    const selUpdate: number[] = []
    for (let run = 0; run < 4; run++) {
      const container = document.createElement('div')
      document.body.append(container)
      const val = ref('item-0')
      const t0 = performance.now()
      const app = createApp({
        render: () => h('div', Array.from({ length: 500 }, (_, i) =>
          h(Select, { key: i, options: selectOpts, value: val.value, ariaLabel: `S${i}` }))),
      })
      app.mount(container)
      await nextTick()
      const t1 = performance.now()
      val.value = 'item-1'
      await nextTick()
      const t2 = performance.now()
      if (run > 0) {
        selMount.push(t1 - t0)
        selUpdate.push(t2 - t1)
      }
      app.unmount()
      container.remove()
    }
    results.select500 = { mountMs: Number(median(selMount).toFixed(2)), updateMs: Number(median(selUpdate).toFixed(2)) }

    // 4. Context changes with 50 children: CheckboxGroup, RadioGroup, Tabs, Accordion
    // CheckboxGroup (50 checkboxes)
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
      let childUpdates = 0
      const Probe = defineComponent({
        props: { idx: Number },
        setup(p) {
          onUpdated(() => { childUpdates++ })
          return () => h(Checkbox, { value: `c-${p.idx}` }, () => `Item ${p.idx}`)
        },
      })
      const app = createApp({
        render: () => h('form', [
          h(CheckboxGroup, { label: 'Group', defaultValue: ['c-0'] }, () =>
            Array.from({ length: 50 }, (_, i) => h(Probe, { key: i, idx: i }))),
        ]),
      })
      app.mount(container)
      await nextTick()
      const mountListeners = tracker.snapshot()
      childSyncWrites = 0
      childUpdates = 0
      const inputs = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      const t0 = performance.now()
      inputs[1]!.click()
      await nextTick()
      const t1 = performance.now()
      HTMLInputElement.prototype.setCustomValidity = origSetCustomValidity
      tracker.restore()
      results.checkboxGroup50 = {
        toggleMs: Number((t1 - t0).toFixed(2)),
        childSyncWrites,
        wrapperUpdates: childUpdates,
        observersCreated: mountListeners.observersCreated,
        listenersAdded: mountListeners.added,
      }
      app.unmount()
      container.remove()
    }

    // RadioGroup (50 radios)
    {
      const container = document.createElement('div')
      document.body.append(container)
      const selected = ref('r-0')
      const tracker = trackListeners()
      let radioUpdates = 0
      const app = createApp({
        render: () => h(RadioGroup, {
          modelValue: selected.value,
          'onUpdate:modelValue': (v: string | undefined) => { if (v !== undefined) selected.value = v },
        }, () => Array.from({ length: 50 }, (_, i) => h(Radio, {
          key: i,
          value: `r-${i}`,
          onVnodeUpdated: () => { radioUpdates++ },
        }, () => `Radio ${i}`))),
      })
      app.mount(container)
      await nextTick()
      const mountListeners = tracker.snapshot()
      radioUpdates = 0
      const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
      const t0 = performance.now()
      inputs[1]!.checked = true
      inputs[1]!.dispatchEvent(new Event('change', { bubbles: true }))
      await nextTick()
      const t1 = performance.now()
      tracker.restore()
      results.radioGroup50 = {
        selectMs: Number((t1 - t0).toFixed(2)),
        radioVnodeUpdates: radioUpdates,
        listenersAdded: mountListeners.added,
      }
      app.unmount()
      container.remove()
    }

    // Tabs (50 tabs)
    {
      const container = document.createElement('div')
      document.body.append(container)
      const active = ref('t-0')
      let tabUpdates = 0
      let panelUpdates = 0
      const app = createApp({
        render: () => h(Tabs, null, () => [
          h(TabList, { ariaLabel: 'Bench tabs' }, () => Array.from({ length: 50 }, (_, i) =>
            h(Tab, { key: i, tabId: `t-${i}`, selected: active.value === `t-${i}`, onVnodeUpdated: () => { tabUpdates++ } }, () => `Tab ${i}`))),
          ...Array.from({ length: 50 }, (_, i) =>
            h(TabPanel, { key: i, tabId: `t-${i}`, hidden: active.value !== `t-${i}`, onVnodeUpdated: () => { panelUpdates++ } }, () => `Panel ${i}`)),
        ]),
      })
      app.mount(container)
      await nextTick()
      tabUpdates = 0
      panelUpdates = 0
      const t0 = performance.now()
      active.value = 't-1'
      await nextTick()
      const t1 = performance.now()
      results.tabs50 = { switchMs: Number((t1 - t0).toFixed(2)), tabUpdates, panelUpdates }
      app.unmount()
      container.remove()
    }

    // Accordion (50 items)
    {
      const container = document.createElement('div')
      document.body.append(container)
      let itemUpdates = 0
      const app = createApp({
        render: () => h(Accordion, { selectionMode: 'single' }, () => Array.from({ length: 50 }, (_, i) =>
          h(AccordionItem, { key: i, title: `Item ${i}`, defaultOpen: i === 0, onVnodeUpdated: () => { itemUpdates++ } }, () => `Body ${i}`))),
      })
      app.mount(container)
      await nextTick()
      itemUpdates = 0
      const details = container.querySelectorAll<HTMLDetailsElement>('details')
      const t0 = performance.now()
      details[1]!.open = true
      details[1]!.dispatchEvent(new Event('toggle'))
      await nextTick()
      const t1 = performance.now()
      results.accordion50 = {
        toggleMs: Number((t1 - t0).toFixed(2)),
        itemUpdates,
        firstStillOpen: details[0]!.open,
        hasNativeName: Boolean(details[0]!.getAttribute('name')),
      }
      app.unmount()
      container.remove()
    }

    // 5. Autocomplete 1,000 and 10,000 options: keystroke work, listeners, ArrowDown, deep vs shallow ref
    for (const count of [1000, 10000]) {
      const rawItems = makeItems(count)
      const container = document.createElement('div')
      document.body.append(container)
      const tracker = trackListeners()
      const itemsDeep = ref(rawItems)
      const tMount0 = performance.now()
      const app = createApp({
        render: () => h(Autocomplete, { items: itemsDeep.value, ariaLabel: 'Search' }),
      })
      app.mount(container)
      await nextTick()
      const tMount1 = performance.now()
      const afterMount = tracker.snapshot()
      tracker.restore()

      const input = container.querySelector<HTMLInputElement>('input')!
      input.focus()
      await nextTick()

      const lowerSpy = vi.spyOn(String.prototype, 'toLowerCase')
      const tKey0 = performance.now()
      input.value = 'option 99'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const tKey1 = performance.now()
      const key1Calls = lowerSpy.mock.calls.length

      lowerSpy.mockClear()
      const tKey2 = performance.now()
      input.value = 'option 999'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const tKey3 = performance.now()
      const key2Calls = lowerSpy.mock.calls.length
      lowerSpy.mockRestore()

      // ArrowDown on full list
      input.value = ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const tNav0 = performance.now()
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await nextTick()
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
      app.unmount()
      container.remove()
    }

    // 6. MultiAutocomplete 1,000 and 10,000 options: keystroke work & sync calls
    for (const count of [1000, 10000]) {
      const rawItems = makeItems(count)
      const container = document.createElement('div')
      document.body.append(container)
      const syncSpy = vi.spyOn(AutocompleteState.prototype, 'sync')
      const itemsRef = shallowRef(rawItems)
      const tMount0 = performance.now()
      const app = createApp({
        render: () => h(MultiAutocomplete, { items: itemsRef.value, label: 'Multi', virtualized: true }),
      })
      app.mount(container)
      await nextTick()
      const tMount1 = performance.now()

      const input = container.querySelector<HTMLInputElement>('input.autocomplete-input')!
      input.focus()
      await nextTick()

      syncSpy.mockClear()
      const tKey0 = performance.now()
      input.value = 'Option 99'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const tKey1 = performance.now()
      const syncCallsPerKeystroke = syncSpy.mock.calls.length
      syncSpy.mockRestore()

      results[`multiAutocomplete_${count}`] = {
        mountMs: Number((tMount1 - tMount0).toFixed(2)),
        keystrokeMs: Number((tKey1 - tKey0).toFixed(2)),
        syncCallsPerKeystroke,
      }
      app.unmount()
      container.remove()
    }

    // 7. Deep ref vs shallowRef wrapping cost on 10,000 items
    {
      const raw = makeItems(10000)
      const t0 = performance.now()
      const deep = ref(raw)
      for (let i = 0; i < deep.value.length; i++) void deep.value[i]!.label
      const t1 = performance.now()
      const shallow = shallowRef(raw)
      for (let i = 0; i < shallow.value.length; i++) void shallow.value[i]!.label
      const t2 = performance.now()
      results.reactivity10k = {
        deepRefAccessMs: Number((t1 - t0).toFixed(2)),
        shallowRefAccessMs: Number((t2 - t1).toFixed(2)),
      }
    }

    console.log('VUE_BENCH_RESULTS=' + JSON.stringify(results, null, 2))
  })
})
