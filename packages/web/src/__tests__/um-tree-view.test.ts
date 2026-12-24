import '../register.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { treeItems, treeViewContract } from '../../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../../core/test-support/tree-view-contract.js'
import type { UmTreeView } from '../elements/um-tree-view.js'

function apply(element: UmTreeView, props: Partial<TreeViewTestProps>) {
  const attributes: Record<string, string | undefined> = {
    label: props.label, 'selection-mode': props.selectionMode, 'error-content': props.errorContent, 'empty-content': props.emptyContent,
    'default-expanded-keys': props.defaultExpandedKeys && JSON.stringify([...props.defaultExpandedKeys]),
    'default-selected-keys': props.defaultSelectedKeys && JSON.stringify([...props.defaultSelectedKeys]),
  }
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined) element.setAttribute(name, value)
  if (props.disabled !== undefined) element.toggleAttribute('disabled', props.disabled)
  if (props.disabledKeys) element.disabledKeys = props.disabledKeys
  if (props.loadChildren) element.loadChildren = props.loadChildren
  if (props.items) element.items = props.items
}

treeViewContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const element = document.createElement('um-tree-view') as UmTreeView
  let current = initial
  element.addEventListener('um-expanded-change', event => current.onExpandedChange?.((event as CustomEvent<{ expandedKeys: string[] }>).detail.expandedKeys))
  element.addEventListener('um-selection-change', event => current.onSelectionChange?.((event as CustomEvent<{ selectedKeys: string[] }>).detail.selectedKeys))
  element.addEventListener('um-action', event => current.onAction?.((event as CustomEvent<{ key: string }>).detail.key))
  apply(element, initial)
  container.append(element)
  const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }
  return {
    container, flush, destroy: () => container.remove(),
    update: async next => { current = { ...current, ...next }; apply(element, next); await flush() },
  }
})

describe('UmTreeView', () => {
  afterEach(() => document.body.replaceChildren())
  const mount = (attributes = '') => {
    document.body.innerHTML = `<um-tree-view label="Files" ${attributes}></um-tree-view>`
    return document.querySelector<UmTreeView>('um-tree-view')!
  }
  const row = (element: UmTreeView, value: string) => element.querySelector<HTMLElement>(`[data-tree-key="item:${value}"]`)

  it('reads JSON attributes and ignores malformed items', () => {
    const element = mount(`expanded-keys='["a"]' selection-mode="single" selected-keys='["b"]'
      items='[{"value":"a","label":"A","children":[{"value":"b","label":"B"}]},{"value":1,"label":"Bad"},null]'`)
    expect([...element.querySelectorAll('[role="treeitem"]')].map(node => node.textContent)).toEqual(['A', 'B'])
    expect(row(element, 'b')!.getAttribute('aria-selected')).toBe('true')
    element.setAttribute('items', 'not json')
    expect(element.querySelectorAll('[role="treeitem"]')).toHaveLength(0)
  })

  it('changes programmatically without events, and keeps state and one listener after reconnecting', () => {
    const element = mount('selection-mode="multiple"')
    element.items = treeItems
    const expand = vi.fn(), select = vi.fn()
    element.addEventListener('um-expanded-change', expand)
    element.addEventListener('um-selection-change', select)
    element.expandedKeys = ['docs']
    element.selectedKeys = new Set(['notes'])
    expect(expand).not.toHaveBeenCalled()
    expect(select).not.toHaveBeenCalled()
    const docs = row(element, 'docs')!
    const parent = element.parentElement!
    element.remove()
    parent.append(element)
    expect(row(element, 'docs')).toBe(docs)
    row(element, 'music')!.click()
    expect(select).toHaveBeenCalledOnce()
    expect(element.selectedKeys).toEqual(['notes', 'music'])
    expect(element.expandedKeys).toEqual(['docs'])
  })

  it('keeps row nodes and focus while rows around them change, and renders custom content', () => {
    const element = mount()
    element.items = treeItems
    const music = row(element, 'music')!
    element.focus()
    expect(document.activeElement).toBe(row(element, 'docs'))
    music.focus()
    element.expandedKeys = ['docs']
    expect(row(element, 'music')).toBe(music)
    expect(document.activeElement).toBe(music)
    element.renderItem = (item, { expanded }) => {
      const node = document.createElement('strong')
      node.textContent = `${item.label} ${expanded}`
      return node
    }
    expect(row(element, 'docs')!.querySelector('strong')!.textContent).toBe('Documents true')
    element.expandedKeys = []
    expect(row(element, 'docs')!.querySelector('strong')!.textContent).toBe('Documents false')
    element.renderItem = (item, { level }) => `${item.label} ${level}`
    const song = { value: 'song', label: 'Song' }
    element.items = [song]
    expect(row(element, 'song')!.textContent).toBe('Song 1')
    element.expandedKeys = ['box']
    element.items = [{ value: 'box', label: 'Box', children: [song] }]
    expect(row(element, 'song')!.textContent).toBe('Song 2')
  })
})
