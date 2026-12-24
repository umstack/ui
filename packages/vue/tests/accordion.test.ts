import { createApp, h, nextTick } from 'vue'
import { expect, it } from 'vitest'
import { expectDisabledSummaries } from '../../core/test-support/accordion-disabled.js'
import Accordion from '../src/Accordion.vue'
import AccordionItem from '../src/AccordionItem.vue'

it('does not toggle disabled items from click or keyboard activation', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const app = createApp({ render: () => h(Accordion, null, () => [
    h(AccordionItem, { title: 'Locked', disabled: true }, () => 'Hidden'),
    h(AccordionItem, { title: 'Open' }, () => 'Shown'),
  ]) })
  try {
    app.mount(container); await nextTick()
    expectDisabledSummaries(container)
  } finally { app.unmount(); container.remove() }
})

it('uses native details name and closes siblings in single selection mode without affecting nested accordions', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const app = createApp({
    render: () => h(Accordion, { selectionMode: 'single' }, () => [
      h(AccordionItem, { title: 'First', defaultOpen: true }, () => [
        h(Accordion, { selectionMode: 'multiple' }, () => [
          h(AccordionItem, { title: 'Nested', defaultOpen: true }, () => 'Inner'),
        ]),
      ]),
      h(AccordionItem, { title: 'Second' }, () => 'Body 2'),
    ]),
  })
  try {
    app.mount(container); await nextTick()
    const [first, nested, second] = [...container.querySelectorAll<HTMLDetailsElement>('details')] as [HTMLDetailsElement, HTMLDetailsElement, HTMLDetailsElement]
    expect(first.getAttribute('name')).toBeTruthy()
    expect(first.getAttribute('name')).toBe(second.getAttribute('name'))
    expect(nested.getAttribute('name')).toBeNull()

    second.open = true
    second.dispatchEvent(new Event('toggle'))
    expect(first.open).toBe(false)
    expect(nested.open).toBe(true)
    expect(second.open).toBe(true)
  } finally { app.unmount(); container.remove() }
})
