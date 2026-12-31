import type { Handle } from '@remix-run/component'
import { FileViewer } from '@umstack/remix/file-viewer'
import { createSampleFiles } from './file-viewer-samples'
import { mountRemixWithI18n } from './remix-i18n'

function FileViewerExample(handle: Handle) {
  const files = createSampleFiles()
  let index = 0
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <FileViewer
        label="Remix course attachments"
        files={files}
        index={index}
        onIndexChange={next => { index = next; void handle.update() }}
      />
      <output aria-live="off">Showing file {index + 1}.</output>
    </div>
  )
}

export function mountRemixFileViewer(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <FileViewerExample />)
}
