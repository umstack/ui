import '../register.js'
import { tabBarContract, type TabBarContractProps } from '../../../core/test-support/tab-bar-contract.js'
import { expect, it, vi } from 'vitest'
import type { TabBarItem, TabBarReorderEvent } from '@umstack/core'
import type { UmTabBar } from '../elements/um-tab-bar.js'

const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

tabBarContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-tab-bar') as UmTabBar
  let state = { ...initial }
  el.addEventListener('um-select', e => {
    const detail = (e as CustomEvent<{ value: string; item: TabBarItem; originalEvent?: Event }>).detail
    state.onSelect?.(detail.value, detail.item, detail.originalEvent)
  })
  el.addEventListener('um-close', e => {
    const detail = (e as CustomEvent<{ value: string; item: TabBarItem }>).detail
    state.onClose?.(detail.value, detail.item)
  })
  el.addEventListener('um-add', () => state.onAdd?.())
  el.addEventListener('um-reorder', e => state.onReorder?.((e as CustomEvent<TabBarReorderEvent>).detail))

  const apply = (props: TabBarContractProps) => {
    el.items = props.items
    if (props.label) el.setAttribute('label', props.label)
    if (props.value !== undefined) el.setAttribute('value', props.value)
    else el.removeAttribute('value')
    if (props.defaultValue !== undefined) el.setAttribute('default-value', props.defaultValue)
    if (props.overflow) el.setAttribute('overflow', props.overflow)
    if (props.maxVisible !== undefined) el.setAttribute('max-visible', String(props.maxVisible))
    else el.removeAttribute('max-visible')
    if (props.closable) el.setAttribute('closable', '')
    else el.removeAttribute('closable')
    if (props.addable) el.setAttribute('addable', '')
    else el.removeAttribute('addable')
    if (props.reorderable) el.setAttribute('reorderable', '')
    else el.removeAttribute('reorderable')
    if (props.labels) el.labels = props.labels
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})

it('keeps focus through an unrelated change and works again after it moves in the page', () => {
  const el = document.createElement('um-tab-bar') as UmTabBar
  el.items = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
  document.body.append(el)
  const tab = (value: string) => el.querySelector<HTMLElement>(`.tab-bar-tab[data-value="${value}"]`)!
  tab('a').focus()
  el.setAttribute('label', 'Files')
  el.setAttribute('addable', '')
  expect(document.activeElement).toBe(tab('a'))

  const onSelect = vi.fn()
  el.addEventListener('um-select', onSelect)
  document.body.prepend(el)
  tab('b').click()
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(tab('b').getAttribute('aria-selected')).toBe('true')
  el.remove()
})
