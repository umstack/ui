import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { TreeView } from '@umstack/remix/tree-view'
import { courseTree, createArchiveLoader } from './catalog-example-data'

function TreeViewExample(handle: Handle) {
  let selected = ['week-1']
  const loadChildren = createArchiveLoader()
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '320px' }}>
      <TreeView
        label="Remix course files"
        items={courseTree}
        defaultExpandedKeys={['lessons']}
        selectionMode="multiple"
        selectedKeys={selected}
        loadChildren={loadChildren}
        onSelectionChange={keys => { selected = keys; void handle.update() }}
      />
      <output aria-live="polite">Selected: {selected.join(', ') || 'none'}</output>
    </div>
  )
}

export function mountRemixTreeView(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<TreeViewExample />)
  return () => root.dispose()
}
