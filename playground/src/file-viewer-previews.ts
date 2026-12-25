import type { UmFileViewer } from '@umstack/web'
import { campusMapFile, createSampleFiles, csvTableRenderer, fileViewerLabelsUk, gradesFile } from './file-viewer-samples'
import { section, showcase } from './showcase'

export function fileViewerPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Course attachments', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <label style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">Open your own files <input type="file" multiple id="file-viewer-input" /></label>
        <um-file-viewer id="file-viewer-attachments" label="Course attachments"></um-file-viewer>
        <output id="file-viewer-output">Showing file 1.</output>
      </div>
    `),
    section('Loading, error and retry', '<um-file-viewer id="file-viewer-retry" label="Unreliable server" src="/demo/minutes.txt" style="inline-size:100%;--file-viewer-block-size:14rem"></um-file-viewer>'),
    section('Type that cannot be shown', '<um-file-viewer id="file-viewer-closed" label="Unsupported file" src="/demo/budget.xlsx" hide-download style="inline-size:100%;--file-viewer-block-size:14rem"></um-file-viewer>'),
    section('Plugged-in renderer', '<um-file-viewer id="file-viewer-custom" label="Grades" style="inline-size:100%;--file-viewer-block-size:16rem"></um-file-viewer>'),
    section('Ukrainian labels', '<um-file-viewer id="file-viewer-uk" lang="uk" label="Вкладення курсу" style="inline-size:100%;--file-viewer-block-size:20rem"></um-file-viewer>'),
    section('Right to left', '<div dir="rtl" style="inline-size:100%"><um-file-viewer id="file-viewer-rtl" label="Right-to-left attachments" style="--file-viewer-block-size:20rem"></um-file-viewer></div>'),
    section('Remix', '<div id="remix-file-viewer-demo" style="inline-size:100%"></div>'),
  )
  const viewer = (id: string) => c.querySelector<UmFileViewer>(`#file-viewer-${id}`)!
  const attachments = viewer('attachments')
  const output = c.querySelector<HTMLOutputElement>('#file-viewer-output')!
  const samples = createSampleFiles()
  attachments.files = samples
  attachments.addEventListener('um-index-change', event => {
    output.textContent = `Showing file ${(event as CustomEvent<{ index: number }>).detail.index + 1}.`
  })
  c.querySelector<HTMLInputElement>('#file-viewer-input')!.addEventListener('change', event => {
    const chosen = [...(event.currentTarget as HTMLInputElement).files ?? []]
    attachments.files = chosen.length ? chosen : samples
    attachments.index = 0
    output.textContent = 'Showing file 1.'
  })

  // Answers slowly and fails first, without a real server.
  let attempts = 0
  viewer('retry').fetchFile = async () => {
    await new Promise(resolve => { setTimeout(resolve, 1200) })
    return ++attempts === 1
      ? new Response('', { status: 503 })
      : new Response('Minutes of the meeting\n\nThe second attempt worked.\n', { headers: { 'content-type': 'text/plain' } })
  }

  const custom = viewer('custom')
  custom.renderers = [csvTableRenderer]
  custom.files = [gradesFile()]
  const ukrainian = viewer('uk')
  ukrainian.labels = fileViewerLabelsUk
  ukrainian.files = createSampleFiles()
  viewer('rtl').files = [campusMapFile(), ...createSampleFiles().slice(2)]

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-file-viewer').then(({ mountRemixFileViewer }) => {
    if (!disposed) dispose = mountRemixFileViewer(c.querySelector('#remix-file-viewer-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
