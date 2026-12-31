import '@umstack/core/css/file-viewer'
import { FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type {
  FileViewerFile,
  FileViewerLabels,
  FileViewerOptions,
  FileViewerRenderer,
  FileViewerSource,
  FileViewerTool,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource } from '@umstack/core'

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function createIcon(path: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  for (const [name, value] of [['aria-hidden', 'true'], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2']] as const) {
    svg.setAttribute(name, value)
  }
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  shape.setAttribute('d', path)
  svg.append(shape)
  return svg
}

/** Reads the JSON `files` attribute, dropping entries that are not a URL or an object with a `src` URL. */
function readFiles(source: string): FileViewerSource[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((item): item is string | FileViewerFile =>
    typeof item === 'string' || (typeof item === 'object' && item !== null && typeof (item as FileViewerFile).src === 'string'))
}

/** Emits `um-index-change` with `{ index }` and `um-file-error` with a `FileViewerError`. */
export class UmFileViewer extends HTMLElement {
  static observedAttributes = [
    'files', 'src', 'name', 'type', 'alt', 'encoding', 'index', 'label', 'hide-download', 'max-text-size',
  ]
  private _controller: FileViewerController | undefined
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _fileList: readonly FileViewerSource[] | undefined
  private _labelOverrides: Partial<FileViewerLabels> | undefined
  private _rendererList: readonly FileViewerRenderer[] | undefined
  private _fetchFile: FileViewerOptions['fetchFile']

  private readonly _root = element('section', 'file-viewer')
  private readonly _name = element('bdi', 'file-viewer-name')
  private readonly _meta = element('span', 'file-viewer-meta')
  private readonly _tools = element('div', 'file-viewer-tools')
  private readonly _download = element('a', 'file-viewer-tool')
  private readonly _message = element('div', 'file-viewer-message')
  private readonly _messageText = element('p', '')
  private readonly _retry = element('button', 'file-viewer-retry')
  private readonly _notice = element('p', 'file-viewer-notice')
  private readonly _status = element('p', 'file-viewer-status')

  connectedCallback() {
    if (!this._controller) {
      this._controller = new FileViewerController({ ...this._options(), defaultIndex: this._number('index') })
      this._build()
    }
    this._disconnect?.()
    this._disconnect = undefined
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = this._controller.connect(this._root, {
      onIndexChange: index => this._emit('um-index-change', { index }),
      onFileError: error => this._emit('um-file-error', error),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._controller || previous === next) return
    if (name === 'index') this._controller.setIndex(this._number('index') ?? 0)
    this._render()
  }

  /** URLs, `File` objects, or `{ src, name?, type?, alt?, encoding? }`. Takes precedence over the attributes. */
  get files(): readonly FileViewerSource[] {
    if (this._fileList) return this._fileList
    const list = this.getAttribute('files')
    if (list !== null) return readFiles(list)
    const src = this.getAttribute('src')
    if (!src) return []
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return [{ src, name: text('name'), type: text('type'), alt: text('alt'), encoding: text('encoding') }]
  }
  set files(files: readonly FileViewerSource[] | undefined) {
    this._fileList = files
    this._render()
  }

  /** Current file, counted from 0. */
  get index(): number { return this._controller?.index ?? this._number('index') ?? 0 }
  set index(index: number) {
    // Moving through the files leaves the attribute alone, so assigning its old value must still take effect.
    this._controller?.setIndex(index)
    this.setAttribute('index', String(index))
    this._render()
  }

  /** Translated strings. */
  get labels(): Partial<FileViewerLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<FileViewerLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get renderers(): readonly FileViewerRenderer[] { return this._rendererList ?? [] }
  set renderers(renderers: readonly FileViewerRenderer[] | undefined) {
    this._rendererList = renderers
    this._render()
  }

  get fetchFile(): FileViewerOptions['fetchFile'] { return this._fetchFile }
  set fetchFile(fetchFile: FileViewerOptions['fetchFile']) {
    this._fetchFile = fetchFile
    this._render()
  }

  private _emit(name: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _number(name: string): number | undefined {
    const value = this.getAttribute(name)
    if (!value?.trim()) return undefined
    const result = Number(value)
    return Number.isFinite(result) ? result : undefined
  }

  private _options(): FileViewerOptions {
    return {
      files: this.files,
      label: this.getAttribute('label') ?? undefined,
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      hideDownload: this.hasAttribute('hide-download'),
      maxTextSize: this._number('max-text-size'),
      renderers: this._rendererList,
      fetchFile: this._fetchFile,
    }
  }

  private _build() {
    const header = element('div', 'file-viewer-header')
    const title = element('div', 'file-viewer-title')
    const body = element('div', 'file-viewer-body')
    title.append(this._name, this._meta)
    this._tools.setAttribute('role', 'group')
    this._download.dataset.fileAction = 'download'
    this._download.append(createIcon(fileViewerDownloadIcon))
    header.append(title, this._tools)
    this._retry.type = 'button'
    this._retry.dataset.fileAction = 'retry'
    this._message.append(this._messageText, this._retry)
    body.append(element('div', 'file-viewer-stage'), this._message)
    this._status.setAttribute('role', 'status')
    this._root.append(header, body, this._notice, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._controller) return
    this._controller.sync(this._options())
    const { view } = this._controller
    setAttr(this._root, 'aria-label', view.label)
    setData(this._root, 'status', view.status)
    this._fill(this._name, view.name)
    this._fill(this._meta, view.meta)
    setAttr(this._tools, 'aria-label', view.toolsLabel)
    this._renderTools(view.tools, view.download !== undefined)
    const { download } = view
    if (download) {
      setAttr(this._download, 'href', download.href ?? null)
      setAttr(this._download, 'download', download.name)
      setAttr(this._download, 'target', download.external ? '_blank' : null)
      setAttr(this._download, 'rel', download.external ? 'noopener noreferrer' : null)
      setAttr(this._download, 'aria-label', download.label)
      setAttr(this._download, 'title', download.label)
      setAttr(this._download, 'aria-disabled', download.busy || !download.href ? 'true' : null)
    }
    this._message.hidden = !view.message
    this._fill(this._messageText, view.message)
    this._retry.hidden = !view.retry
    this._fill(this._retry, view.retry ?? '')
    this._notice.hidden = !view.notice
    this._fill(this._notice, view.notice)
    this._fill(this._status, view.announcement)
    if (this._disconnect) this._controller.update()
  }

  /** Rewriting identical text could make a screen reader repeat it. */
  private _fill(node: HTMLElement, text: string) {
    if (node.textContent !== text) node.textContent = text
  }

  private _renderTools(tools: readonly FileViewerTool[], download: boolean) {
    // Reuse buttons by action so the pressed one keeps focus.
    const existing = new Map([...this._tools.querySelectorAll('button')].map(button => [button.dataset.fileAction, button]))
    const nodes: HTMLElement[] = tools.map(tool => {
      let button = existing.get(tool.action)
      if (!button) {
        button = element('button', 'file-viewer-tool')
        button.type = 'button'
        button.dataset.fileAction = tool.action
        if (tool.icon) button.append(createIcon(tool.icon))
      }
      setAttr(button, 'aria-label', tool.label)
      setAttr(button, 'title', tool.label)
      setAttr(button, 'aria-disabled', tool.disabled ? 'true' : null)
      if (tool.text) this._fill(button, tool.text)
      return button
    })
    if (download) nodes.push(this._download)
    const keep = new Set<Element>(nodes)
    // Insert only what moved: detaching a focused button would drop its focus.
    for (const node of [...this._tools.children]) if (!keep.has(node)) node.remove()
    nodes.forEach((node, index) => {
      if (this._tools.children[index] !== node) this._tools.insertBefore(node, this._tools.children[index] ?? null)
    })
  }
}
