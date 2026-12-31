import type { Handle } from '@remix-run/component'
import { TreeView } from '@umstack/remix/tree-view'
import { courseTree, createArchiveLoader } from './catalog-example-data'
import { mountRemixWithI18n } from './remix-i18n'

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
  return mountRemixWithI18n(container, () => <TreeViewExample />)
}
