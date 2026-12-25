import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FileViewerController, fileViewerImageLayout, fileViewerKind } from '../file-viewer.js'
import type { FileViewerOptions } from '../file-viewer.js'

let disconnect = () => {}
beforeEach(() => {
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = () => {}
})
afterEach(() => {
  disconnect()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

/** The controller needs only the stage from an adapter's markup. */
function start(options: FileViewerOptions) {
  document.body.innerHTML = '<section><div class="file-viewer-stage"></div></section>'
  const controller = new FileViewerController(options)
  const onFileError = vi.fn()
  disconnect = controller.connect(document.querySelector('section')!, { onIndexChange() {}, onFileError, render() {} })
  const reach = (status: string) => vi.waitFor(() => expect(controller.view.status).toBe(status), { interval: 1, timeout: 4000 })
  return { controller, onFileError, reach, stage: document.querySelector<HTMLElement>('.file-viewer-stage')! }
}

it.each([
  ['a.PDF', '', 'pdf'],
  ['photo.jpeg', 'application/octet-stream', 'image'],
  ['page.html', 'text/html; charset=utf-8', 'text'],
  ['data', 'application/ld+json', 'text'],
  // Operating systems report TypeScript as a video container.
  ['main.ts', 'video/mp2t', 'text'],
  // XML that only claims to be an image could carry scripts.
  ['x', 'image/evil+xml', 'other'],
  ['report.docx', '', 'other'],
  ['constructor', '', 'other'],
  ['a.constructor', '', 'other'],
])('shows %s with type "%s" as %s', (name, type, kind) => {
  expect(fileViewerKind(name, type)).toBe(kind)
})

it('fits an image to the stage in either rotation without enlarging it', () => {
  const natural = { width: 1000, height: 500 }
  const stage = { width: 500, height: 400 }
  expect(fileViewerImageLayout(natural, stage, 1, 0).canvas).toEqual({ width: 500, height: 250 })
  expect(fileViewerImageLayout(natural, stage, 1, 90)).toEqual({ canvas: { width: 200, height: 400 }, image: { width: 400, height: 200 } })
  expect(fileViewerImageLayout({ width: 20, height: 10 }, stage, 2, 180).canvas).toEqual({ width: 40, height: 20 })
})

it('decodes a declared encoding, prefers a byte order mark, and survives an unknown one', async () => {
  const cyrillic = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xb3, 0xf2])
  const read = async (options: FileViewerOptions) => {
    disconnect()
    const { reach, stage } = start(options)
    await reach('ready')
    return stage.textContent
  }
  expect(await read({ files: [{ src: new Blob([cyrillic]), name: 'a.txt', encoding: 'windows-1251' }] })).toBe('Привіт')
  expect(await read({ files: [{ src: new Blob(['\ufeffПривіт']), name: 'a.txt', encoding: 'windows-1251' }] })).toBe('Привіт')
  expect(await read({ files: [{ src: new Blob(['Привіт']), name: 'a.txt', encoding: 'nonsense' }] })).toBe('Привіт')
  vi.stubGlobal('fetch', async () => new Response(cyrillic, { headers: { 'content-type': 'text/plain; charset=windows-1251' } }))
  expect(await read({ files: ['/a.txt'] })).toBe('Привіт')
})

it('cuts long text at a whole character and says so', async () => {
  const { controller, reach, stage } = start({ files: [{ src: new Blob(['ééé']), name: 'a.txt' }], maxTextSize: 3 })
  await reach('ready')
  expect([stage.textContent, controller.view.notice]).toEqual(['é', 'Only the beginning of this file is shown. Download it to read the rest.'])
})

it('refuses a binary file with a text name', async () => {
  const { reach, stage } = start({ files: [{ src: new Blob(['a\0b']), name: 'a.txt' }] })
  await reach('unsupported')
  expect(stage.textContent).toBe('')
})

it('asks the server when the address does not tell the type', async () => {
  vi.stubGlobal('fetch', async () => new Response('%PDF-1.7', { headers: { 'content-type': 'application/pdf' } }))
  const { controller, reach, stage } = start({ files: ['/file.php?id=3'] })
  await reach('ready')
  expect([controller.view.kind, stage.querySelector('iframe') !== null]).toEqual(['pdf', true])
})

it('offers the download when the browser has no PDF viewer', async () => {
  vi.stubGlobal('navigator', { pdfViewerEnabled: false })
  const { controller, reach } = start({ files: [new File(['%PDF-1.7'], 'a.pdf')] })
  await reach('unsupported')
  expect(controller.view.message).toContain('This browser cannot show PDF files here.')
})

it('aborts the request and ignores its answer after disconnecting', async () => {
  let signal!: AbortSignal
  let answer!: (response: Response) => void
  const fetchFile = (_url: string, init: { signal: AbortSignal }) => {
    signal = init.signal
    return new Promise<Response>(resolve => { answer = resolve })
  }
  const { onFileError, stage } = start({ files: ['/a.txt'], fetchFile })
  await vi.waitFor(() => expect(answer).toBeDefined(), { interval: 1, timeout: 4000 })
  disconnect()
  expect(signal.aborted).toBe(true)
  answer(new Response('late', { status: 500 }))
  await new Promise<void>(resolve => { queueMicrotask(resolve) })
  expect([stage.childNodes.length, onFileError.mock.calls.length]).toEqual([0, 0])
})

it('turns a renderer that throws into an error', async () => {
  const { onFileError, reach, stage } = start({
    files: [new File(['x'], 'a.docx')],
    renderers: [{ matches: () => true, render() { throw new Error('Unreadable') } }],
  })
  await reach('error')
  expect(onFileError).toHaveBeenCalledExactlyOnceWith({ index: 0, reason: 'renderer' })
  expect(stage.childNodes.length).toBe(0)
})
