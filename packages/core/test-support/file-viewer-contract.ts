import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FileViewerError, FileViewerOptions } from '../src/file-viewer.js'

export interface FileViewerContractProps extends FileViewerOptions {
  onIndexChange?: (index: number) => void
  onFileError?: (error: FileViewerError) => void
}

export interface FileViewerHarness {
  /** Replace all component props on the mounted instance. */
  update(props: FileViewerContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount FileViewer in `host`. Web Components have no controlled mode. */
export function fileViewerContract(
  name: string,
  mount: (host: HTMLElement, props: FileViewerContractProps) => FileViewerHarness | Promise<FileViewerHarness>,
  { controlled = true } = {},
) {
  describe(`${name} FileViewer`, () => {
    let host: HTMLElement
    let app: FileViewerHarness | undefined
    let urls: Map<string, Blob>
    let request: ReturnType<typeof vi.fn<(url: string, init: { signal: AbortSignal }) => Promise<Response>>>

    const settle = async (done: () => boolean) => {
      // Reading a Blob takes several turns of the event loop in jsdom.
      await vi.waitFor(async () => {
        await app!.flush()
        if (!done()) throw new Error(`Still ${status()}: ${host.textContent}`)
      }, { interval: 1, timeout: 4000 })
    }
    const start = async (props: FileViewerContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const root = () => host.querySelector<HTMLElement>('.file-viewer')!
    const status = () => root().dataset.status
    const part = <T extends HTMLElement = HTMLElement>(value: string) => host.querySelector<T>(`.file-viewer-${value}`)
    const tool = (action: string) => host.querySelector<HTMLElement>(`[data-file-action="${action}"]`)
    const link = () => tool('download') as HTMLAnchorElement
    const press = async (action: string) => {
      tool(action)!.focus()
      tool(action)!.click()
      await app!.flush()
    }
    const loadImage = async (event = 'load') => {
      await settle(() => part('image') !== null)
      part('image')!.dispatchEvent(new Event(event))
      await app!.flush()
    }
    const text = (content: string, fileName: string, type = 'text/plain') => new File([content], fileName, { type })
    const shown = (content: string) => settle(() => status() === 'ready' && part('text')?.textContent === content)

    beforeEach(() => {
      host = document.createElement('div')
      document.body.append(host)
      urls = new Map()
      let count = 0
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      URL.createObjectURL = vi.fn((blob: Blob) => {
        const url = `blob:test/${++count}`
        urls.set(url, blob)
        return url
      })
      URL.revokeObjectURL = vi.fn((url: string) => { urls.delete(url) })
      request = vi.fn()
      vi.stubGlobal('fetch', request)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
    })

    it('shows the source of markup without rendering it, and offers it as a neutral download', async () => {
      const source = '<img src=x onerror="alert(1)"><script>alert(2)</script>'
      await start({ files: [text(source, 'page.html', 'text/html')], label: 'Attachment' })
      expect(root().getAttribute('aria-label')).toBe('Attachment')
      await shown(source)
      expect(part('stage')!.querySelector('img, script, iframe')).toBeNull()
      expect([part('stage')!.tabIndex, part('stage')!.getAttribute('aria-label')]).toEqual([0, 'page.html'])
      expect([part('name')!.textContent, part('meta')!.textContent]).toEqual(['page.html', `${source.length} B`])
      expect([link().download, link().hasAttribute('target')]).toEqual(['page.html', false])
      expect(urls.get(link().getAttribute('href')!)!.type).toBe('application/octet-stream')
      expect(part('message')).toSatisfy((node: HTMLElement | null) => node === null || !!node.hidden)
    })

    it('zooms and rotates an image and keeps focus on the pressed button', async () => {
      await start({ files: [{ src: new File(['x'], 'map.png', { type: 'image/png' }), alt: 'Campus map' }] })
      await settle(() => part('image') !== null)
      expect([status(), tool('zoom-in')!.getAttribute('aria-disabled')]).toEqual(['loading', 'true'])
      await loadImage()
      const image = part<HTMLImageElement>('image')!
      expect([status(), image.alt, urls.get(image.src)!.type]).toEqual(['ready', 'Campus map', 'image/png'])
      expect([tool('zoom-out')!.getAttribute('aria-disabled'), tool('zoom-in')!.getAttribute('aria-disabled')]).toEqual(['true', null])
      await press('zoom-in')
      expect([tool('zoom-reset')!.textContent?.trim(), part('status')!.textContent, image.style.width]).toEqual(['150%', '150%', '450px'])
      await press('rotate')
      expect([image.style.transform, part('canvas')!.style.width]).toEqual(['translate(-50%, -50%) rotate(90deg)', '225px'])
      expect([part('status')!.textContent, document.activeElement]).toEqual(['Rotated 90°', tool('rotate')])
      part('stage')!.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(tool('zoom-reset')!.textContent?.trim()).toBe('100%')
    })

    it('never gives an SVG file an address that could run its scripts', async () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
      await start({ files: [new File([source], 'logo.svg', { type: 'image/svg+xml' })] })
      await loadImage()
      expect(part('image')!.getAttribute('src')).toMatch(/^data:image\/svg\+xml;charset=utf-8,/)
      expect(part('stage')!.querySelector('svg')).toBeNull()
      expect([...urls.values()].map(blob => blob.type)).toEqual(expect.not.arrayContaining(['image/svg+xml']))
    })

    it('gives a real PDF to the browser and rejects another file under that name', async () => {
      const onFileError = vi.fn()
      await start({
        files: [new File(['%PDF-1.7 …'], 'plan.pdf', { type: 'text/html' }), new File(['<script></script>'], 'fake.pdf', { type: 'application/pdf' })]
          .map(src => ({ src, type: 'application/pdf' })),
        onFileError,
      })
      await settle(() => status() === 'ready')
      const frame = part<HTMLIFrameElement>('pdf')!
      expect([frame.title, urls.get(frame.src)!.type]).toEqual(['plan.pdf', 'application/pdf'])
      await press('next')
      await settle(() => status() === 'error')
      expect(part('pdf')).toBeNull()
      expect(onFileError).toHaveBeenCalledExactlyOnceWith({ index: 1, reason: 'damaged' })
    })

    it('moves between files, reports each move once, and releases the previous file', async () => {
      const onIndexChange = vi.fn()
      await start({ files: [text('one', 'a.txt'), text('two', 'b.txt')], onIndexChange })
      await shown('one')
      expect(part('status')!.textContent).toBe('')
      const old = link().getAttribute('href')!
      await press('previous')
      expect(onIndexChange).not.toHaveBeenCalled()
      await press('next')
      await shown('two')
      expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1)
      expect([part('meta')!.textContent, part('status')!.textContent]).toEqual(['2 of 2 · 3 B', 'b.txt, 2 of 2 · 3 B'])
      expect([tool('next')!.getAttribute('aria-disabled'), document.activeElement]).toEqual(['true', tool('next')])
      expect(urls.has(old)).toBe(false)
      await app!.destroy()
      app = undefined
      expect(urls.size).toBe(0)
    })

    it('does not reload when the list is rebuilt, and stays on its file when the list grows', async () => {
      const [first, second] = [text('one', 'a.txt'), text('two', 'b.txt')]
      const viewer = await start({ files: [first] })
      await shown('one')
      const content = part('text')
      await viewer.update({ files: [first] })
      await viewer.update({ files: [second, first] })
      await viewer.flush()
      expect([part('text'), part('meta')!.textContent]).toEqual([content, '2 of 2 · 3 B'])
    })

    it('explains a failed request and tries again', async () => {
      const onFileError = vi.fn()
      request.mockResolvedValueOnce(new Response('', { status: 404 }))
      await start({ files: ['/files/notes%20%E2%84%961.txt?v=2'], onFileError })
      await settle(() => status() === 'error')
      expect(onFileError).toHaveBeenCalledExactlyOnceWith({ index: 0, reason: 'http', status: 404 })
      expect([part('name')!.textContent, part('message')!.querySelector('p')!.textContent, tool('retry')!.textContent]).toEqual(['notes №1.txt', 'This file could not be loaded. Check your connection and try again.', 'Try again'])
      expect(part('status')!.textContent).toBe('This file could not be loaded. Check your connection and try again.')
      request.mockResolvedValueOnce(new Response('hello', { headers: { 'content-type': 'text/plain' } }))
      await press('retry')
      expect(document.activeElement).toBe(part('stage'))
      await shown('hello')
    })

    it('says when it cannot show a type and still offers the download', async () => {
      await start({ files: ['https://example.com/report.docx'] })
      await settle(() => status() === 'unsupported')
      expect(part('message')!.textContent).toContain('This type of file cannot be shown here.')
      expect([link().getAttribute('href'), link().target, link().rel]).toEqual(['https://example.com/report.docx', '_blank', 'noopener noreferrer'])
      expect(request).not.toHaveBeenCalled()
    })

    it('refuses a script URL', async () => {
      const onFileError = vi.fn()
      await start({ files: [{ src: 'java\nscript:alert(1)', name: 'photo.png' }], onFileError })
      await settle(() => status() === 'error')
      expect(onFileError).toHaveBeenCalledExactlyOnceWith({ index: 0, reason: 'blocked' })
      expect([part('image'), link().hasAttribute('href'), link().getAttribute('aria-disabled')]).toEqual([null, false, 'true'])
    })

    it('downloads a remote file, and leaves the link to the browser after a failure', async () => {
      await start({ files: ['https://example.com/photo.png'] })
      await loadImage()
      const click = async () => {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true })
        // jsdom cannot navigate. The viewer has already decided when the event reaches the host.
        host.addEventListener('click', bubbled => { prevented = bubbled.defaultPrevented; bubbled.preventDefault() }, { once: true })
        let prevented = false
        link().dispatchEvent(event)
        await app!.flush()
        return prevented
      }
      request.mockRejectedValueOnce(new TypeError('Failed to fetch'))
      expect(await click()).toBe(true)
      await settle(() => part('notice')?.textContent === 'The download failed. Select Download again to open the file in a new tab.')
      expect([await click(), request.mock.calls.length]).toEqual([false, 1])
      await app!.destroy()

      let answer!: (response: Response) => void
      request.mockReturnValueOnce(new Promise(resolve => { answer = resolve }))
      await start({ files: ['https://example.com/photo.png'] })
      await loadImage()
      await click()
      expect([link().getAttribute('aria-disabled'), part('notice')!.textContent]).toEqual(['true', 'Preparing the download…'])
      answer(new Response('bytes'))
      await settle(() => part('status')!.textContent === 'Download started.')
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce()
      expect(link().getAttribute('href')).toMatch(/^blob:/)
    })

    it('uses a plugged-in renderer and cleans it up', async () => {
      const cleanup = vi.fn()
      const fetchFile = vi.fn(async () => new Response('%PDF-1.7'))
      await start({
        files: ['/plan.pdf'],
        fetchFile,
        renderers: [{
          matches: file => file.kind === 'pdf',
          async render(container, file) {
            container.textContent = `${file.name}: ${await file.blob.text()}`
            return cleanup
          },
        }],
      })
      await settle(() => status() === 'ready')
      expect([part('custom')!.textContent, part('pdf')]).toEqual(['plan.pdf: %PDF-1.7', null])
      expect([fetchFile.mock.calls.length, request.mock.calls.length]).toEqual([1, 0])
      await app!.destroy()
      app = undefined
      expect(cleanup).toHaveBeenCalledOnce()
    })

    it('shows translated text and an empty list', async () => {
      const labels = { viewer: 'Перегляд файлу', empty: 'Немає файлу.' }
      await start({ files: [], labels })
      expect([root().getAttribute('aria-label'), status(), part('message')!.textContent?.trim()]).toEqual(['Перегляд файлу', 'empty', 'Немає файлу.'])
    })

    it.runIf(controlled)('waits for the owner to accept a move', async () => {
      const onIndexChange = vi.fn()
      const props = { files: [text('one', 'a.txt'), text('two', 'b.txt')], index: 0, onIndexChange }
      const viewer = await start(props)
      await shown('one')
      await press('next')
      expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1)
      expect(part('text')!.textContent).toBe('one')
      await viewer.update({ ...props, index: 1 })
      await shown('two')
    })
  })
}
