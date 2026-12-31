import type { ContextMenuAction, ContextMenuOptions, HoverCardOptions, MenubarOptions, RangeSliderOptions, SplitterOptions } from '@umstack/core'
import { expect, it } from 'vitest'
import { areaControlsContract } from '../../../core/test-support/area-controls-contract.js'
import '../register.js'
import type { UmContextMenu } from '../elements/um-context-menu.js'
import type { UmRangeSlider } from '../elements/um-range-slider.js'

const properties = new Set(['items', 'labels', 'formatOptions'])

/** Lists and objects are properties, everything else is an attribute. */
function apply(element: HTMLElement, props: object) {
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) continue
    const attribute = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    if (name === 'defaultValue') element.setAttribute(attribute, JSON.stringify(value))
    else if (properties.has(name)) Object.assign(element, { [name]: value })
    else if (value === undefined || value === false && name !== 'open') element.removeAttribute(attribute)
    else element.setAttribute(attribute, value === true ? '' : String(value))
  }
}

function makeMount<Options extends object>(tag: string, content: string, events: Record<string, (current: Options, detail: never) => void>) {
  return async (initial: Options, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    container.innerHTML = `<${tag}>${content}</${tag}>`
    const element = container.firstElementChild as HTMLElement
    let current = initial
    for (const [type, listener] of Object.entries(events)) element.addEventListener(type, event => listener(current, (event as CustomEvent).detail as never))
    apply(element, initial)
    parent.append(container)
    return {
      container,
      flush: () => Promise.resolve(),
      destroy: () => container.remove(),
      async update(next: object) { current = { ...current, ...next }; apply(element, next) },
    }
  }
}

areaControlsContract('Web', {
  Splitter: makeMount<SplitterOptions>('um-splitter', '<a href="#files">Files</a><p slot="end">Editor</p>', {
    'um-size-change': (current, { size }: { size: number }) => current.onSizeChange?.(size),
    'um-size-commit': (current, { size }: { size: number }) => current.onSizeCommit?.(size),
  }),
  HoverCard: makeMount<HoverCardOptions>('um-hover-card', '<a href="#olena">Olena</a><button type="button" slot="content">Write</button>', {
    'um-open-change': (current, { open }: { open: boolean }) => current.onOpenChange?.(open),
  }),
  ContextMenu: makeMount<ContextMenuOptions>('um-context-menu', '<button type="button" data-row="7">Report</button><input aria-label="Note">', {
    'um-action': (current, action: ContextMenuAction) => current.onAction?.(action),
    'um-open-change': (current, { open }: { open: boolean }) => current.onOpenChange?.(open),
  }),
  Menubar: makeMount<MenubarOptions>('um-menubar', '', {
    'um-action': (current, { key }: { key: string }) => current.onAction?.(key),
    'um-open-change': (current, { open }: { open: boolean }) => current.onOpenChange?.(open),
  }),
  RangeSlider: makeMount<RangeSliderOptions>('um-range-slider', '', {
    'um-value-change': (current, { value }: { value: [number, number] }) => current.onValueChange?.(value),
    'um-value-commit': (current, { value }: { value: [number, number] }) => current.onValueCommit?.(value),
  }),
}, { controlledRange: false })

it('takes values and items from code before and after the element is in the page', () => {
  const slider = document.createElement('um-range-slider') as UmRangeSlider
  expect(slider.value).toEqual([0, 100])
  slider.value = [20, 30]
  document.body.append(slider)
  expect(slider.value).toEqual([20, 30])
  slider.value = [40, 10]
  expect([...slider.querySelectorAll('input')].map(input => input.value)).toEqual(['10', '40'])

  const menu = document.createElement('um-context-menu') as UmContextMenu
  menu.setAttribute('items', '[{"key":"open","label":"Open"}]')
  expect(menu.items).toEqual([{ key: 'open', label: 'Open' }])
  menu.setAttribute('items', 'broken')
  expect(menu.items).toEqual([])
  document.body.replaceChildren()
})

it('puts content that arrives later into its place', async () => {
  document.body.innerHTML = '<um-splitter><p>One</p></um-splitter>'
  const late = document.createElement('p')
  late.slot = 'end'
  document.querySelector('um-splitter')!.append(late)
  await Promise.resolve()
  expect(late.parentElement!.className).toContain('splitter-end')
  document.body.replaceChildren()
})
