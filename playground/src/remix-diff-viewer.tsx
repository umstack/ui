import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { DiffViewer, type DiffViewerView } from '@umstack/remix/diff-viewer'
import { diffExample } from './diff-viewer-example-data'

function DiffViewerExample(handle: Handle) {
  const { name, oldText, newText, labels } = diffExample()
  let view: DiffViewerView = 'unified'
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <DiffViewer
        label={`Remix: ${name}`}
        oldText={oldText}
        newText={newText}
        labels={labels}
        view={view}
        onViewChange={next => { view = next; void handle.update() }}
      />
      <output>view: {view}</output>
    </div>
  )
}

export function mountRemixDiffViewer(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<DiffViewerExample />)
  return () => root.dispose()
}
