import { createRoot } from '@remix-run/component'
import { expect, it } from 'vitest'
import { controlledTreeViewContract, treeItems, treeViewContract } from '../../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../../core/test-support/tree-view-contract.js'
import { TreeView } from '../tree-view.js'

const mount = async (initial: TreeViewTestProps) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  const draw = async () => { root.render(<TreeView {...current} />); await flush() }
  await draw()
  return { container, flush, destroy: () => root.dispose(), update: async (next: Partial<TreeViewTestProps>) => { current = { ...current, ...next }; await draw() } }
}
treeViewContract('Remix', mount)
controlledTreeViewContract('Remix', mount)

it('renders custom item content from the current row', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  root.render(<TreeView items={treeItems} class="wide" defaultExpandedKeys={['docs']} renderItem={(item, row) => <strong>{`${item.label} ${row.level}`}</strong>} />)
  root.flush()
  expect(container.querySelector('.tree-view.wide [data-tree-key="item:notes"] strong')!.textContent).toBe('Notes 2')
  expect(container.querySelector('.tree-view-description')).toBeNull()
  root.dispose()
})
