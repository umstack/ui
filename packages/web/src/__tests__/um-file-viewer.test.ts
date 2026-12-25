import { afterEach, beforeAll, expect, it } from 'vitest'
import { fileViewerContract } from '../../../core/test-support/file-viewer-contract.js'
import type { FileViewerContractProps } from '../../../core/test-support/file-viewer-contract.js'
import { UmFileViewer } from '../elements/um-file-viewer.js'

beforeAll(() => {
  if (!customElements.get('um-file-viewer')) customElements.define('um-file-viewer', UmFileViewer)
})
afterEach(() => document.body.replaceChildren())

// The index attribute sets the position and events report moves, so there is no controlled owner to test.
fileViewerContract('Web', (host, initial) => {
  let current = initial
  const viewer = document.createElement('um-file-viewer') as UmFileViewer
  const apply = (props: FileViewerContractProps) => {
    current = props
    viewer.files = props.files
    viewer.labels = props.labels
    viewer.renderers = props.renderers
    viewer.fetchFile = props.fetchFile
    if (props.label) viewer.setAttribute('label', props.label)
  }
  viewer.addEventListener('um-index-change', event => current.onIndexChange?.((event as CustomEvent).detail.index))
  viewer.addEventListener('um-file-error', event => current.onFileError?.((event as CustomEvent).detail))
  apply(initial)
  host.append(viewer)
  return {
    update: apply,
    flush: () => Promise.resolve(),
    destroy: () => viewer.remove(),
  }
}, { controlled: false })

it('reads one file or a JSON list from attributes and moves from code', () => {
  document.body.innerHTML = '<um-file-viewer src="/x?id=1" name="Budget.xlsx"></um-file-viewer>'
  const viewer = document.querySelector<UmFileViewer>('um-file-viewer')!
  const name = () => viewer.querySelector('.file-viewer-name')!.textContent
  expect(name()).toBe('Budget.xlsx')
  viewer.setAttribute('files', '["/a.zip", {"src":"/b.zip","name":"Second"}, 4, null, {"name":"none"}]')
  expect([viewer.files.length, name()]).toEqual([2, 'a.zip'])
  viewer.index = 1
  expect(name()).toBe('Second')
  viewer.querySelector<HTMLElement>('[data-file-action="previous"]')!.click()
  expect([viewer.index, name()]).toEqual([0, 'a.zip'])
  viewer.index = 1
  expect(name()).toBe('Second')
  viewer.setAttribute('files', 'not json')
  expect(viewer.files).toEqual([])
})
