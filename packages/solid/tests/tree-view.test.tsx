import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import { afterEach, expect, it } from 'vitest'
import { controlledTreeViewContract, treeItems, treeViewContract } from '../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
import { TreeView } from '../src/tree-view.js'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }
const mount = async (initial: TreeViewTestProps) => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<TreeViewTestProps>({ ...initial })
  const destroy = render(() => <TreeView {...props()} />, container)
  await flush()
  return { container, flush, destroy, update: async (next: Partial<TreeViewTestProps>) => { setProps(previous => ({ ...previous, ...next })); await flush() } }
}
treeViewContract('Solid', mount)
controlledTreeViewContract('Solid', mount)

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })
it('keeps row elements while branches open, and updates custom content', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const [expanded, setExpanded] = createSignal<string[]>([])
  cleanup = render(() => (
    <TreeView class="wide" items={treeItems} expandedKeys={expanded()} onExpandedChange={setExpanded}
      renderItem={(item, row) => <strong>{`${item.label} ${row.expanded}`}</strong>} />
  ), container)
  await flush()
  const row = (value: string) => container.querySelector<HTMLElement>(`.wide [data-tree-key="item:${value}"]`)!
  const music = row('music')
  row('docs').querySelector<HTMLElement>('[data-tree-toggle]')!.click()
  await flush()
  expect(row('music')).toBe(music)
  expect(row('docs').querySelector('strong')!.textContent).toBe('Documents true')
  expect(row('reports')).not.toBeNull()
  // A press focuses the row before the click, so its content must stay in place.
  const label = row('music').querySelector('strong')
  row('music').focus()
  await flush()
  expect(row('music').tabIndex).toBe(0)
  expect(row('music').querySelector('strong')).toBe(label)
})
