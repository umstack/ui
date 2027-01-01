import { createApp, h, nextTick, reactive, shallowReactive } from 'vue'
import { afterEach, expect, it } from 'vitest'
import { controlledTreeViewContract, treeViewContract } from '../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
import { TreeView } from '../src/tree-view.js'
import type { TreeItem, TreeRow } from '../src/tree-view.js'

const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }
const mount = async (initial: TreeViewTestProps) => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<TreeViewTestProps>({ ...initial })
  const app = createApp({ render: () => {
    const { onExpandedChange, onSelectionChange, onAction, ...props } = state
    return h(TreeView, { ...props, onExpandedChange, onSelectionChange, onAction })
  } })
  app.mount(container)
  await flush()
  return { container, flush, destroy: () => app.unmount(), update: async (next: Partial<TreeViewTestProps>) => { Object.assign(state, next); await flush() } }
}
treeViewContract('Vue', mount)
controlledTreeViewContract('Vue', mount)

const cleanup: (() => void)[] = []
afterEach(() => { cleanup.splice(0).forEach(fn => fn()); document.body.replaceChildren() })
it('supports v-model bindings, in-place item edits, and the item slot', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const children: TreeItem[] = [{ value: 'b', label: 'B' }]
  const state = reactive({ items: [{ value: 'a', label: 'A', children }], expanded: [] as string[], selected: [] as string[] })
  const app = createApp({ render: () => h(TreeView, {
    items: state.items, selectionMode: 'single', class: 'wide', 'aria-label': 'Files',
    expandedKeys: state.expanded, 'onUpdate:expandedKeys': (keys: string[]) => { state.expanded = keys },
    selectedKeys: state.selected, 'onUpdate:selectedKeys': (keys: string[]) => { state.selected = keys },
  }, { item: ({ item, row }: { item: TreeItem; row: TreeRow }) => h('strong', `${item.label} ${row.level}`) }) })
  cleanup.push(() => app.unmount())
  app.mount(container)
  container.querySelector<HTMLElement>('[data-tree-toggle]')!.click()
  await flush()
  expect(state.expanded).toEqual(['a'])
  state.items[0]!.children.push({ value: 'c', label: 'C' })
  state.items[0]!.children[0]!.label = 'Renamed'
  await flush()
  expect([...container.querySelectorAll('strong')].map(node => node.textContent)).toEqual(['A 1', 'Renamed 2', 'C 2'])
  container.querySelector<HTMLElement>('[data-tree-key="item:c"]')!.click()
  await flush()
  expect(state.selected).toEqual(['c'])
  expect(container.querySelector('.tree-view.wide')).not.toBeNull()
  expect(container.querySelectorAll('[aria-label="Files"]')).toHaveLength(1)
})

it('renders only the rows that changed, and every row with a slot', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const props = shallowReactive({ items: ['a', 'b', 'c'].map(value => ({ value, label: value, description: '' })), slot: false, word: 'one' })
  const app = createApp({ render: () => h(TreeView, { items: props.items, selectionMode: 'multiple' }, props.slot ? { item: () => props.word } : {}) })
  cleanup.push(() => app.unmount())
  app.mount(container)
  await flush()
  const rows = () => [...container.querySelectorAll<HTMLElement>('[role="treeitem"]')]
  // Vue keeps the latest virtual node on its element, and reuses it for a row that it skips.
  const rendered = async (change: () => void) => {
    const before = rows().map(node => Reflect.get(node, '__vnode'))
    change()
    await flush()
    return rows().map((node, index) => Reflect.get(node, '__vnode') !== before[index])
  }
  expect(await rendered(() => rows()[1]!.click())).toEqual([true, true, false])
  props.items[2]!.description = 'new'
  expect(await rendered(() => { props.items = [...props.items] })).toEqual([false, false, true])
  expect(rows()[2]!.textContent).toBe('cnew')
  props.slot = true
  await flush()
  props.word = 'two'
  await flush()
  expect(rows().map(node => node.textContent)).toEqual(['two', 'two', 'two'])
})
