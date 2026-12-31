import { carouselNextIcon, carouselPreviousIcon } from './carousel.js'
import { observeElementSize } from './element-size.js'
import type { I18nContextValue } from './i18n/context.js'
import { formatFileSize, formatLocalizedFileSize } from './upload.js'

export type FileViewerKind = 'pdf' | 'image' | 'text' | 'other'
export type FileViewerStatus = 'empty' | 'loading' | 'ready' | 'error' | 'unsupported'

export interface FileViewerFile {
  /** A URL, or a `File` / `Blob` that is already in memory. */
  src: string | Blob
  /** Shown and used for the download. Defaults to the file name or the last part of the URL. */
  name?: string
  /** MIME type. Set it when neither the name nor the server identifies the file. */
  type?: string
  /** Text alternative of an image. Defaults to the name. */
  alt?: string
  /** Character encoding of a text file, such as `windows-1251`. Defaults to its byte order mark, the server, or UTF-8. */
  encoding?: string
}

export type FileViewerSource = string | Blob | FileViewerFile

export interface FileViewerRendererFile {
  name: string
  /** Lowercase MIME type without parameters, or an empty string. */
  type: string
  kind: FileViewerKind
}

/** Replaces the built-in display for the files it matches, for example to plug in a PDF engine. */
export interface FileViewerRenderer {
  matches(file: FileViewerRendererFile): boolean
  /**
   * Draws the file into an empty element. The viewer shows its loading state until a returned
   * promise settles, and its error state when that promise rejects. Return a function to clean up.
   */
  render(container: HTMLElement, file: FileViewerRendererFile & { blob: Blob; signal: AbortSignal }): FileViewerCleanup | Promise<FileViewerCleanup>
}
export type FileViewerCleanup = void | (() => void)

/** Every string the viewer shows or announces. Replace them to translate it. */
export interface FileViewerLabels {
  /** Name of the region when the application supplies none. */
  viewer: string
  /** Name of a file that has none. */
  file: string
  tools: string
  previous: string
  next: string
  zoomIn: string
  zoomOut: string
  zoomReset: string
  rotate: string
  download: string
  retry: string
  loading: string
  error: string
  unsupported: string
  /** The browser cannot show PDF files inside a page. */
  noPdfViewer: string
  empty: string
  truncated: string
  downloading: string
  downloaded: string
  downloadFailed: string
  /** Position in the list, from 1. */
  position: (index: number, count: number) => string
  size: (bytes: number) => string
  zoomed: (percent: number) => string
  rotated: (degrees: number) => string
}

export interface FileViewerError {
  index: number
  /** `blocked`: the URL scheme is not allowed. `damaged`: the content is not what its type says. */
  reason: 'blocked' | 'network' | 'http' | 'damaged' | 'renderer'
  /** HTTP status when the reason is `http`. */
  status?: number
}

export interface FileViewerOptions {
  files?: readonly FileViewerSource[]
  /** Zero-based current file, owned by the parent. */
  index?: number
  defaultIndex?: number
  /** Names the region. */
  label?: string
  labels?: Partial<FileViewerLabels>
  hideDownload?: boolean
  /** Bytes of a text file to show. Defaults to 1 MiB. */
  maxTextSize?: number
  renderers?: readonly FileViewerRenderer[]
  /** Requests a URL, for example with an authorization header. Defaults to `fetch`. */
  fetchFile?: (url: string, init: { signal: AbortSignal }) => Promise<Response>
  i18n?: I18nContextValue
}

export type FileViewerAction = 'previous' | 'next' | 'zoom-out' | 'zoom-reset' | 'zoom-in' | 'rotate'

export interface FileViewerTool {
  action: FileViewerAction
  label: string
  /** Path data for a 24 by 24 stroked icon. Absent when `text` is shown instead. */
  icon?: string
  text?: string
  /** Rendered as `aria-disabled`, so the button keeps focus at either end. */
  disabled: boolean
}

/** Everything an adapter renders. The controller fills the stage itself. */
export interface FileViewerView {
  label: string
  name: string
  /** Position and size, such as "2 of 3 · 14 KB". */
  meta: string
  kind: FileViewerKind
  status: FileViewerStatus
  toolsLabel: string
  tools: FileViewerTool[]
  download: {
    label: string
    /** Absent until there is something safe to link to. */
    href: string | undefined
    name: string
    /** The link leaves the page when the browser does not download it. */
    external: boolean
    busy: boolean
  } | undefined
  /** Shown over the stage while there is nothing to display. */
  message: string
  /** Name of the retry button after an error. */
  retry: string | undefined
  /** Shown under the stage. */
  notice: string
  /** Polite announcement of the last change the reader asked for, or of a failure. */
  announcement: string
}

export interface FileViewerBinding {
  onIndexChange(index: number): void
  onFileError(error: FileViewerError): void
  /** Renders `controller.view` again. */
  render(): void
}

const defaultLabels: FileViewerLabels = {
  viewer: 'File viewer',
  file: 'File',
  tools: 'File tools',
  previous: 'Previous file',
  next: 'Next file',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Reset zoom',
  rotate: 'Rotate',
  download: 'Download',
  retry: 'Try again',
  loading: 'Loading…',
  error: 'This file could not be loaded. Check your connection and try again.',
  unsupported: 'This type of file cannot be shown here. Download it to open it in another app.',
  noPdfViewer: 'This browser cannot show PDF files here. Download the file to open it.',
  empty: 'There is no file to show.',
  truncated: 'Only the beginning of this file is shown. Download it to read the rest.',
  downloading: 'Preparing the download…',
  downloaded: 'Download started.',
  downloadFailed: 'The download failed. Select Download again to open the file in a new tab.',
  position: (index, count) => `${index} of ${count}`,
  size: formatFileSize,
  zoomed: percent => `${percent}%`,
  rotated: degrees => `Rotated ${degrees}°`,
}

export const fileViewerDownloadIcon = 'M12 4v11m-5-5 5 5 5-5M5 20h14'
const zoomInIcon = 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15.5 15.5 20 20M11 8.5v5M8.5 11h5'
const zoomOutIcon = 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15.5 15.5 20 20M8.5 11h5'
const rotateIcon = 'M19 12a7 7 0 1 1-2-4.9L19 9M19 4v5h-5'

const zoomLevels = [1, 1.5, 2, 3, 4, 6, 8]
const maxZoom = 8
const defaultMaxTextSize = 1024 * 1024
/** A PDF may start with other bytes, but its header must be near the beginning. */
const pdfHeaderRange = 1024

const svgType = 'image/svg+xml'
const imageTypes: Readonly<Record<string, string>> = {
  png: 'image/png', apng: 'image/apng', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon', svg: svgType,
  heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff',
}
const KNOWN_IMAGE_TYPES: ReadonlySet<string> = /* @__PURE__ */ new Set(/* @__PURE__ */ Object.values(imageTypes))
const isKnownImage = (type: string) => KNOWN_IMAGE_TYPES.has(type)
/** Only some browsers can decode these. */
const rareImage = /^image\/(?:heic|heif|tiff)$/
// Literals, not sets built at load time: those would stay in every bundle that uses any core helper.
const textExtension = /^(?:txt|text|log|md|markdown|csv|tsv|json|jsonl|xml|html|htm|xhtml|css|scss|js|mjs|cjs|jsx|ts|tsx|yaml|yml|toml|ini|conf|sql|sh|py|java|c|h|cpp|cs|go|rs|rb|php|swift|kt|vue|svelte|vtt|srt)$/
/** Not worth a request only to say that the browser cannot show them. */
const closedExtension = /^(?:doc|docx|xls|xlsx|ppt|pptx|odt|ods|odp|rtf|epub|zip|rar|7z|gz|tar|mp3|wav|ogg|mp4|mov|avi|mkv|webm|exe|dmg|apk|iso)$/

function mimeType(type: string | null | undefined): string {
  const name = type?.split(';', 1)[0]!.trim().toLowerCase() ?? ''
  // Servers send this when they do not know the type either.
  return name === 'application/octet-stream' ? '' : name
}

function kindOfType(type: string): FileViewerKind {
  if (type === 'application/pdf' || type === 'application/x-pdf') return 'pdf'
  if (isKnownImage(type)) return 'image'
  if (type.startsWith('text/') || /^application\/(?:.+\+)?(?:json|xml|javascript|yaml|x-yaml|sql|x-sh|toml)$/.test(type)) return 'text'
  return 'other'
}

function extensionOf(name: string): string {
  return /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ''
}

function kindOfExtension(extension: string): FileViewerKind {
  if (extension === 'pdf') return 'pdf'
  if (Object.hasOwn(imageTypes, extension)) return 'image'
  return textExtension.test(extension) ? 'text' : 'other'
}

/** How the viewer shows a file. HTML and other markup is text; its source is shown and never rendered. */
export function fileViewerKind(name: string, type = ''): FileViewerKind {
  const kind = kindOfType(mimeType(type))
  return kind === 'other' ? kindOfExtension(extensionOf(name)) : kind
}

function schemeOf(url: string): string {
  // Browsers ignore these characters, so `java\nscript:` is a script URL too.
  return /^([a-z][a-z0-9+.-]*):/i.exec(url.replace(/[\u0000-\u0020]/g, ''))?.[1]?.toLowerCase() ?? ''
}

const WEB_SCHEMES: ReadonlySet<string> = /* @__PURE__ */ new Set(['', 'http', 'https'])
const EXTRA_ALLOWED_SCHEMES: ReadonlySet<string> = /* @__PURE__ */ new Set(['blob', 'data'])

const isWebUrl = (url: string) => WEB_SCHEMES.has(schemeOf(url))
const isAllowedUrl = (url: string) => {
  const scheme = schemeOf(url)
  return WEB_SCHEMES.has(scheme) || EXTRA_ALLOWED_SCHEMES.has(scheme)
}

function nameOfUrl(url: string): string {
  if (!isWebUrl(url)) return ''
  const name = url.replace(/[?#].*$/s, '').replace(/^[a-z]+:\/\/[^/]*/i, '').split('/').at(-1)!
  // Unlike decodeURIComponent, form decoding accepts malformed escapes.
  return new URLSearchParams(`name=${name.replaceAll('+', '%2B').replaceAll('&', '%26')}`).get('name')!
}

function normalize(source: FileViewerSource): FileViewerFile {
  const file = typeof source === 'string' || source instanceof Blob ? { src: source } : source
  if (file.name) return file
  const { src } = file
  return { ...file, name: typeof src === 'string' ? nameOfUrl(src) : 'name' in src && typeof src.name === 'string' ? src.name : '' }
}

/** Arrays are often rebuilt on every render, so files are compared by what they load. */
function sameFile(a: FileViewerFile | undefined, b: FileViewerFile | undefined): boolean {
  return a === b || (!!a && !!b && a.src === b.src && a.name === b.name && a.type === b.type && a.encoding === b.encoding)
}

export interface FileViewerImageLayout {
  /** Scrollable area around the rotated image. */
  canvas: { width: number; height: number }
  /** Image before rotation. */
  image: { width: number; height: number }
}

/** Sizes an image so that a zoom of 1 fits the stage without enlarging the image. */
export function fileViewerImageLayout(
  natural: { width: number; height: number },
  stage: { width: number; height: number },
  zoom: number,
  rotation: number,
): FileViewerImageLayout {
  const turned = rotation % 180 !== 0
  const width = turned ? natural.height : natural.width
  const height = turned ? natural.width : natural.height
  // A hidden stage has no size yet.
  const fit = stage.width && stage.height ? Math.min(1, stage.width / width, stage.height / height) : 1
  const scale = fit * zoom
  return {
    canvas: { width: Math.floor(width * scale), height: Math.floor(height * scale) },
    image: { width: Math.floor(natural.width * scale), height: Math.floor(natural.height * scale) },
  }
}

type Requested = { ok: true; response: Response } | { ok: false; reason: 'network' } | { ok: false; reason: 'http'; status: number }

/** The only place where a failed request becomes a value. */
function request(url: string, options: FileViewerOptions, signal: AbortSignal): Promise<Requested> {
  return Promise.resolve()
    .then(() => (options.fetchFile ?? fetch)(url, { signal }))
    .then(
      (response): Requested => response.ok ? { ok: true, response } : { ok: false, reason: 'http', status: response.status },
      (): Requested => ({ ok: false, reason: 'network' }),
    )
}

/** Resolves to `undefined` when the connection drops or a file on disk is no longer readable. */
function settled<Value>(value: Promise<Value>): Promise<Value | undefined> {
  return value.then(result => result, () => undefined)
}

const encodings: readonly [string, readonly number[]][] = [['utf-8', [0xef, 0xbb, 0xbf]], ['utf-16le', [0xff, 0xfe]], ['utf-16be', [0xfe, 0xff]]]

function decoderFor(encoding: string): TextDecoder {
  try {
    return new TextDecoder(encoding)
  } catch {
    // The label came from the application or the server and names no known encoding.
    return new TextDecoder()
  }
}

function decode(buffer: ArrayBuffer, encoding: string | undefined): string {
  const bytes = new Uint8Array(buffer)
  const marked = encodings.find(([, mark]) => mark.every((byte, index) => bytes[index] === byte))?.[0]
  // Streaming drops a character that the size limit cut in half.
  return decoderFor(marked ?? encoding ?? 'utf-8').decode(bytes, { stream: true })
}

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string): HTMLElementTagNameMap[Name] {
  const node = document.createElement(name)
  node.className = className
  return node
}

type SessionMessage = 'loading' | 'error' | 'unsupported' | 'noPdfViewer'

/** One file being shown, with everything that has to be released afterwards. */
interface Session {
  file: FileViewerFile
  abort: AbortController
  cleanup: (() => void)[]
  status: FileViewerStatus
  kind: FileViewerKind
  message: SessionMessage
  truncated: boolean
  size: number | undefined
  /** Object URL of a neutral type, so opening it can never run the file. */
  downloadUrl: string | undefined
  download: 'idle' | 'pending' | 'failed'
  image: { canvas: HTMLElement; element: HTMLImageElement } | undefined
}

/**
 * State, loading, and stage content shared by every adapter. The adapter renders `view` and calls
 * `sync()` with the current props before each render and `update()` after it.
 */
export class FileViewerController {
  private options: FileViewerOptions
  private files: FileViewerFile[]
  private internalIndex: number
  private session: Session | undefined
  private zoom = 1
  private rotation = 0
  private announcement = ''
  /** Loading stays silent until the reader asks for a file. */
  private asked = false
  private root: HTMLElement | undefined
  private binding: FileViewerBinding | undefined

  constructor(options: FileViewerOptions = {}) {
    this.options = options
    this.files = (options.files ?? []).map(normalize)
    this.internalIndex = options.defaultIndex ?? 0
  }

  private get labels(): FileViewerLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    return {
      viewer: labels?.viewer ?? i18n.t('fileViewer.viewer', defaultLabels.viewer),
      file: labels?.file ?? i18n.t('fileViewer.file', defaultLabels.file),
      tools: labels?.tools ?? i18n.t('fileViewer.tools', defaultLabels.tools),
      previous: labels?.previous ?? i18n.t('fileViewer.previous', defaultLabels.previous),
      next: labels?.next ?? i18n.t('fileViewer.next', defaultLabels.next),
      zoomIn: labels?.zoomIn ?? i18n.t('fileViewer.zoomIn', defaultLabels.zoomIn),
      zoomOut: labels?.zoomOut ?? i18n.t('fileViewer.zoomOut', defaultLabels.zoomOut),
      zoomReset: labels?.zoomReset ?? i18n.t('fileViewer.zoomReset', defaultLabels.zoomReset),
      rotate: labels?.rotate ?? i18n.t('fileViewer.rotate', defaultLabels.rotate),
      download: labels?.download ?? i18n.t('fileViewer.download', defaultLabels.download),
      retry: labels?.retry ?? i18n.t('fileViewer.retry', defaultLabels.retry),
      loading: labels?.loading ?? i18n.t('fileViewer.loading', defaultLabels.loading),
      error: labels?.error ?? i18n.t('fileViewer.error', defaultLabels.error),
      unsupported: labels?.unsupported ?? i18n.t('fileViewer.unsupported', defaultLabels.unsupported),
      noPdfViewer: labels?.noPdfViewer ?? i18n.t('fileViewer.noPdfViewer', defaultLabels.noPdfViewer),
      empty: labels?.empty ?? i18n.t('fileViewer.empty', defaultLabels.empty),
      truncated: labels?.truncated ?? i18n.t('fileViewer.truncated', defaultLabels.truncated),
      downloading: labels?.downloading ?? i18n.t('fileViewer.downloading', defaultLabels.downloading),
      downloaded: labels?.downloaded ?? i18n.t('fileViewer.downloaded', defaultLabels.downloaded),
      downloadFailed: labels?.downloadFailed ?? i18n.t('fileViewer.downloadFailed', defaultLabels.downloadFailed),
      position: labels?.position ?? ((index, count) => i18n.t('fileViewer.position', '{index} of {count}', { index, count })),
      size: labels?.size ?? (bytes => formatLocalizedFileSize(bytes, i18n.locale)),
      zoomed: labels?.zoomed ?? defaultLabels.zoomed,
      rotated: labels?.rotated ?? (degrees => i18n.t('fileViewer.rotated', 'Rotated {degrees}°', { degrees })),
    }
  }

  /** Current file, limited to the list. */
  get index(): number {
    const index = this.options.index ?? this.internalIndex
    return Number.isFinite(index) ? Math.max(0, Math.min(this.files.length - 1, Math.floor(index))) : 0
  }

  private get file(): FileViewerFile | undefined { return this.files[this.index] }

  /** The loaded file, unless the props have already moved on to another one. */
  private get current(): Session | undefined {
    return this.session && sameFile(this.session.file, this.file) ? this.session : undefined
  }

  sync(options: FileViewerOptions): void {
    const shown = this.file
    this.options = options
    this.files = (options.files ?? []).map(normalize)
    // Keep showing the same file when others are added or removed before it.
    if (options.index === undefined && shown && !sameFile(shown, this.file)) {
      const moved = this.files.findIndex(file => sameFile(file, shown))
      if (moved !== -1) this.internalIndex = moved
    }
  }

  /** Moves an uncontrolled viewer from code. */
  setIndex(index: number): void { this.internalIndex = index }

  get view(): FileViewerView {
    const { labels, files, file, current } = this
    const status: FileViewerStatus = !file ? 'empty' : current?.status ?? 'loading'
    const kind = current?.kind ?? (file ? fileViewerKind(file.name ?? '', typeof file.src === 'string' ? file.type : file.type || file.src.type) : 'other')
    const name = file ? file.name || labels.file : ''
    const size = current?.size ?? (file && typeof file.src !== 'string' ? file.src.size : undefined)
    const meta = [
      files.length > 1 ? labels.position(this.index + 1, files.length) : '',
      size === undefined ? '' : labels.size(size),
    ].filter(Boolean).join(' · ')
    const direct = file && typeof file.src === 'string' && isWebUrl(file.src) ? file.src : undefined
    return {
      label: this.options.label || labels.viewer,
      name,
      meta,
      kind,
      status,
      toolsLabel: labels.tools,
      tools: this.tools(labels, kind, status),
      download: file && !this.options.hideDownload ? {
        label: labels.download,
        href: current?.downloadUrl ?? direct,
        name,
        external: !current?.downloadUrl && direct !== undefined,
        busy: current?.download === 'pending',
      } : undefined,
      message: status === 'ready' ? '' : status === 'empty' ? labels.empty : labels[current?.message ?? 'loading'],
      retry: status === 'error' ? labels.retry : undefined,
      notice: current?.download === 'pending' ? labels.downloading
        : current?.download === 'failed' ? labels.downloadFailed
          : current?.truncated ? labels.truncated : '',
      announcement: this.announcement,
    }
  }

  private tools(labels: FileViewerLabels, kind: FileViewerKind, status: FileViewerStatus): FileViewerTool[] {
    const tools: FileViewerTool[] = []
    if (this.files.length > 1) {
      tools.push(
        { action: 'previous', label: labels.previous, icon: carouselPreviousIcon, disabled: this.index === 0 },
        { action: 'next', label: labels.next, icon: carouselNextIcon, disabled: this.index === this.files.length - 1 },
      )
    }
    if (kind === 'image' && (status === 'loading' || this.current?.image)) {
      const waiting = status !== 'ready'
      const text = `${Math.round(this.zoom * 100)}%`
      tools.push(
        { action: 'zoom-out', label: labels.zoomOut, icon: zoomOutIcon, disabled: waiting || this.zoom <= 1 },
        { action: 'zoom-reset', label: `${labels.zoomReset}, ${text}`, text, disabled: waiting || this.zoom === 1 },
        { action: 'zoom-in', label: labels.zoomIn, icon: zoomInIcon, disabled: waiting || this.zoom >= maxZoom },
        { action: 'rotate', label: labels.rotate, icon: rotateIcon, disabled: waiting },
      )
    }
    return tools
  }

  /** Starts the viewer inside rendered markup. Returns the cleanup; it can be connected again. */
  connect(root: HTMLElement, binding: FileViewerBinding): () => void {
    this.root = root
    this.binding = binding
    const events = new AbortController()
    const { signal } = events
    const stage = this.stage!
    root.addEventListener('click', event => this.click(event), { signal })
    stage.addEventListener('keydown', event => this.keydown(event), { signal })
    stage.addEventListener('wheel', event => {
      // Trackpads report a pinch as a wheel with the Control key.
      if (!event.ctrlKey || !this.movable) return
      event.preventDefault()
      this.zoomTo(this.zoom * Math.exp(-event.deltaY * 0.01), event)
    }, { signal, passive: false })
    stage.addEventListener('dblclick', event => {
      if (this.movable) this.zoomTo(this.zoom > 1 ? 1 : 2, event)
    }, { signal })
    this.connectDrag(stage, signal)
    const stopObserving = observeElementSize(stage, () => this.layout())
    this.update()
    return () => {
      events.abort()
      stopObserving()
      this.release()
      this.root = this.binding = undefined
    }
  }

  /** Loads the current file after a render when it changed. */
  update(): void {
    if (!this.root) return
    const { file } = this
    if (this.current) {
      const image = this.current.image?.element
      if (image) image.alt = file?.alt ?? (file?.name || this.labels.file)
      return
    }
    const replaced = this.session !== undefined
    this.release()
    if (!file) {
      if (replaced) this.binding?.render()
      return
    }
    const { kind } = this.view
    const session: Session = {
      file, abort: new AbortController(), cleanup: [], status: 'loading', kind, message: 'loading', truncated: false,
      size: undefined, downloadUrl: undefined, download: 'idle', image: undefined,
    }
    this.session = session
    this.zoom = 1
    this.rotation = 0
    if (this.asked) this.announcement = this.labels.loading
    if (typeof file.src !== 'string') this.keep(session, file.src)
    void this.load(session)
    this.binding?.render()
  }

  private get stage(): HTMLElement | null | undefined { return this.root?.querySelector<HTMLElement>('.file-viewer-stage') }
  private get movable(): boolean { return this.current?.status === 'ready' && this.current.image !== undefined }

  private release(): void {
    const { session, stage } = this
    this.session = undefined
    session?.abort.abort()
    for (const run of session?.cleanup.splice(0) ?? []) run()
    if (!stage) return
    stage.replaceChildren()
    stage.scrollTo?.(0, 0)
    for (const name of ['tabindex', 'role', 'aria-label', 'data-kind', 'data-dragging', 'dir']) stage.removeAttribute(name)
  }

  private objectUrl(session: Session, blob: Blob, type: string): string {
    // The file's own type is untrusted: an object URL of HTML would run with this page's rights.
    const url = URL.createObjectURL(new Blob([blob], { type }))
    session.cleanup.push(() => URL.revokeObjectURL(url))
    return url
  }

  /** Remembers the bytes, so the download needs no second request. */
  private keep(session: Session, blob: Blob): void {
    session.size = blob.size
    session.downloadUrl = this.objectUrl(session, blob, 'application/octet-stream')
  }

  private async load(session: Session): Promise<void> {
    const { file, abort: { signal } } = session
    const { src } = file
    const name = file.name ?? ''
    // Mounting can disconnect at once and connect again; only the last connection should send a request.
    await Promise.resolve()
    if (signal.aborted) return
    if (typeof src === 'string' && !isAllowedUrl(src)) return this.fail(session, 'blocked')

    let type = mimeType(file.type) || (typeof src === 'string' ? '' : mimeType(src.type))
    let kind = fileViewerKind(name, type)
    let encoding = file.encoding
    let blob = typeof src === 'string' ? undefined : src
    if (typeof src === 'string') {
      const plugged = this.rendererFor({ name, type, kind })
      if (!plugged) {
        if (kind === 'other' && (type || closedExtension.test(extensionOf(name)))) return this.refuse(session)
        if (kind === 'pdf' && navigator.pdfViewerEnabled === false) return this.refuse(session, 'noPdfViewer')
        // An image element needs no permission from another origin, unlike a request.
        if (kind === 'image' && !this.options.fetchFile && isWebUrl(src)) return this.showImage(session, src, type || imageTypes[extensionOf(name)]!)
      }
      const result = await request(src, this.options, signal)
      if (signal.aborted) return
      if (!result.ok) return this.fail(session, result.reason, result.reason === 'http' ? result.status : undefined)
      const { response } = result
      const header = response.headers.get('content-type')
      encoding ??= /charset\s*=\s*"?([^\s;"]+)/i.exec(header ?? '')?.[1]
      // An address such as `/file.php?id=3` says less than the server does.
      if (!type && (kind === 'other' || kind === 'text') && kindOfType(mimeType(header)) !== 'other') {
        type = mimeType(header)
        kind = kindOfType(type)
      }
      session.kind = kind
      if (kind === 'other' && !plugged && !this.rendererFor({ name, type: type || mimeType(header), kind })) {
        void settled(response.body?.cancel() ?? Promise.resolve())
        return this.refuse(session)
      }
      type ||= mimeType(header)
      blob = await settled(response.blob())
      if (signal.aborted) return
      if (!blob) return this.fail(session, 'network')
      this.keep(session, blob)
    }
    if (blob) await this.show(session, blob, { name, type, kind }, encoding)
  }

  private rendererFor(file: FileViewerRendererFile): FileViewerRenderer | undefined {
    return this.options.renderers?.find(renderer => renderer.matches(file))
  }

  private async show(session: Session, blob: Blob, info: FileViewerRendererFile, encoding: string | undefined): Promise<void> {
    const { abort: { signal } } = session
    const renderer = this.rendererFor(info)
    if (renderer) return this.showCustom(session, renderer, blob, info)

    if (info.kind === 'pdf') {
      if (navigator.pdfViewerEnabled === false) return this.refuse(session, 'noPdfViewer')
      const header = await settled(blob.slice(0, pdfHeaderRange).arrayBuffer())
      if (signal.aborted) return
      if (!header || !decode(header, 'windows-1252').includes('%PDF-')) return this.fail(session, 'damaged')
      const frame = element('iframe', 'file-viewer-pdf')
      frame.title = info.name || this.labels.file
      frame.src = this.objectUrl(session, blob, 'application/pdf')
      this.stage?.append(frame)
      return this.ready(session)
    }
    if (info.kind === 'image') {
      const type = isKnownImage(info.type) ? info.type : imageTypes[extensionOf(info.name)]!
      if (type !== svgType) return this.showImage(session, this.objectUrl(session, blob, type), type)
      // An image element never runs SVG scripts, but an object URL opened in a new tab would.
      const bytes = await settled(blob.arrayBuffer())
      if (signal.aborted) return
      if (!bytes) return this.fail(session, 'network')
      return this.showImage(session, `data:${svgType};charset=utf-8,${encodeURIComponent(decode(bytes, encoding))}`, type)
    }
    if (info.kind === 'text') {
      const limit = Math.max(1, this.options.maxTextSize ?? defaultMaxTextSize)
      const bytes = await settled(blob.slice(0, limit).arrayBuffer())
      if (signal.aborted) return
      if (!bytes) return this.fail(session, 'network')
      const text = decode(bytes, encoding)
      // Text has no null characters: this is a binary file with a misleading name.
      if (text.includes('\0')) return this.refuse(session)
      const content = element('pre', 'file-viewer-text')
      content.dir = 'auto'
      content.textContent = text
      session.truncated = blob.size > limit
      this.stage?.append(content)
      return this.ready(session)
    }
    this.refuse(session)
  }

  private async showCustom(session: Session, renderer: FileViewerRenderer, blob: Blob, info: FileViewerRendererFile): Promise<void> {
    const { signal } = session.abort
    const container = element('div', 'file-viewer-custom')
    this.stage?.append(container)
    // Application code: a throw or a rejection becomes the error state.
    const result = await Promise.resolve()
      .then(() => renderer.render(container, { ...info, blob, signal }))
      .then(cleanup => ({ ok: true as const, cleanup }), () => ({ ok: false as const }))
    if (!result.ok) {
      if (!signal.aborted) this.fail(session, 'renderer')
      return
    }
    if (signal.aborted) return result.cleanup?.()
    if (result.cleanup) session.cleanup.push(result.cleanup)
    this.ready(session)
  }

  private showImage(session: Session, url: string, type: string): void {
    const { signal } = session.abort
    const canvas = element('div', 'file-viewer-canvas')
    const image = element('img', 'file-viewer-image')
    image.alt = session.file.alt ?? (session.file.name || this.labels.file)
    image.draggable = false
    image.addEventListener('load', () => {
      session.image = { canvas, element: image }
      this.layout()
      this.ready(session)
    }, { signal, once: true })
    image.addEventListener('error', () => {
      if (rareImage.test(type)) this.refuse(session)
      else this.fail(session, 'damaged')
    }, { signal, once: true })
    image.src = url
    canvas.append(image)
    this.stage?.append(canvas)
  }

  private ready(session: Session): void {
    session.status = 'ready'
    const { stage } = this
    // The browser's PDF viewer and custom content bring their own focus and scrolling.
    if (stage && stage.querySelector(':scope > :is(.file-viewer-canvas, .file-viewer-text)')) {
      stage.tabIndex = 0
      stage.setAttribute('role', 'group')
      stage.setAttribute('aria-label', session.file.name || this.labels.file)
    }
    if (session.image && stage) {
      stage.dataset.kind = 'image'
      // Panning measures from the left in every page direction.
      stage.dir = 'ltr'
    }
    if (this.asked) {
      const { name, meta } = this.view
      this.announcement = [name, meta].filter(Boolean).join(', ')
    }
    this.binding?.render()
  }

  private refuse(session: Session, message: SessionMessage = 'unsupported'): void {
    this.stop(session, 'unsupported', message)
    this.binding?.render()
  }

  private fail(session: Session, reason: FileViewerError['reason'], status?: number): void {
    this.stop(session, 'error', 'error')
    this.binding?.onFileError({ index: this.index, reason, ...(status === undefined ? {} : { status }) })
    this.binding?.render()
  }

  private stop(session: Session, status: 'error' | 'unsupported', message: SessionMessage): void {
    this.stage?.replaceChildren()
    session.image = undefined
    session.status = status
    session.message = message
    this.announcement = this.labels[message]
  }

  private click(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-file-action]') : null
    if (!target || this.stage?.contains(target)) return
    const action = target.dataset.fileAction as FileViewerAction | 'retry' | 'download'
    if (action === 'download') return this.clickDownload(event)
    if (target.getAttribute('aria-disabled') === 'true') return
    if (action === 'previous') this.go(this.index - 1)
    else if (action === 'next') this.go(this.index + 1)
    else if (action === 'zoom-in') this.step(1)
    else if (action === 'zoom-out') this.step(-1)
    else if (action === 'zoom-reset') this.step(0)
    else if (action === 'rotate') this.rotate()
    else if (action === 'retry') this.retry()
  }

  private go(index: number): void {
    if (index < 0 || index >= this.files.length || index === this.index) return
    this.asked = true
    if (this.options.index === undefined) this.internalIndex = index
    this.binding?.onIndexChange(index)
    this.binding?.render()
  }

  private retry(): void {
    // The button is about to disappear.
    if (this.stage) {
      this.stage.tabIndex = -1
      this.stage.focus()
    }
    this.asked = true
    this.release()
    if (this.stage) this.stage.tabIndex = -1
    this.update()
  }

  /** Moves to the next zoom level in a direction, or back to the whole image. */
  private step(direction: 1 | -1 | 0): void {
    if (!this.movable) return
    const next = direction === 0 ? 1
      : direction > 0 ? zoomLevels.find(level => level > this.zoom) ?? maxZoom
        : zoomLevels.filter(level => level < this.zoom).at(-1) ?? 1
    this.announcement = this.labels.zoomed(Math.round(next * 100))
    this.zoomTo(next)
  }

  private rotate(): void {
    if (!this.movable) return
    this.rotation = (this.rotation + 90) % 360
    this.announcement = this.labels.rotated(this.rotation)
    this.layout()
    this.binding?.render()
  }

  /** Keeps the point under the pointer, or the middle of the stage, in place. */
  private zoomTo(zoom: number, pointer?: { clientX: number; clientY: number }): void {
    const { stage } = this
    if (!stage) return
    const box = stage.getBoundingClientRect()
    const x = pointer ? pointer.clientX - box.left : stage.clientWidth / 2
    const y = pointer ? pointer.clientY - box.top : stage.clientHeight / 2
    // rtl: an image stage always scrolls from the left, because ready() sets dir="ltr" on it.
    const left = (stage.scrollLeft + x) / (stage.scrollWidth || 1)
    const top = (stage.scrollTop + y) / (stage.scrollHeight || 1)
    this.zoom = Math.min(maxZoom, Math.max(1, zoom))
    this.layout()
    // rtl: an image stage always scrolls from the left, because ready() sets dir="ltr" on it.
    stage.scrollLeft = left * stage.scrollWidth - x
    stage.scrollTop = top * stage.scrollHeight - y
    this.binding?.render()
  }

  private layout(): void {
    const { stage, session } = this
    if (!stage || !session?.image) return
    const { canvas, element: image } = session.image
    // An SVG without a size of its own reports zero in some browsers.
    const natural = { width: image.naturalWidth || 300, height: image.naturalHeight || 150 }
    // The outer size ignores scrollbars, which would otherwise change the fit as they appear.
    const layout = fileViewerImageLayout(natural, { width: stage.offsetWidth, height: stage.offsetHeight }, this.zoom, this.rotation)
    canvas.style.width = `${layout.canvas.width}px`
    canvas.style.height = `${layout.canvas.height}px`
    image.style.width = `${layout.image.width}px`
    image.style.height = `${layout.image.height}px`
    image.style.transform = `translate(-50%, -50%) rotate(${this.rotation}deg)`
    stage.toggleAttribute('data-movable', this.zoom > 1)
  }

  private keydown(event: KeyboardEvent): void {
    if (event.target !== this.stage || !this.movable || event.ctrlKey || event.metaKey || event.altKey) return
    const direction = ({ '+': 1, '=': 1, '-': -1, '0': 0 } as const)[event.key]
    if (direction === undefined) return
    event.preventDefault()
    this.step(direction)
  }

  /** Touch and the keyboard scroll natively. A mouse has nothing to hold on to, so it drags. */
  private connectDrag(stage: HTMLElement, signal: AbortSignal): void {
    let drag: { pointer: number; x: number; y: number } | undefined
    stage.addEventListener('pointerdown', event => {
      // The stage itself is the target of its scrollbars.
      if (event.pointerType === 'touch' || event.button !== 0 || event.target === stage || !this.movable || this.zoom === 1) return
      drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
      stage.setAttribute('data-dragging', '')
    }, { signal })
    window.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.pointer) return
      // rtl: an image stage always scrolls from the left, because ready() sets dir="ltr" on it.
      stage.scrollLeft -= event.clientX - drag.x
      stage.scrollTop -= event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
    }, { signal })
    for (const name of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(name, event => {
        if (event.pointerId !== drag?.pointer) return
        drag = undefined
        stage.removeAttribute('data-dragging')
      }, { signal })
    }
  }

  private clickDownload(event: MouseEvent): void {
    const { current } = this
    const src = current?.file.src
    if (!current || current.download === 'pending') return event.preventDefault()
    if (current.downloadUrl) {
      this.announcement = this.labels.downloaded
      this.binding?.render()
      return
    }
    // Opening in a new tab, and any link after a failed attempt, stays with the browser.
    if (typeof src !== 'string' || current.download === 'failed' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    // Browsers ignore the download attribute for other origins, and a plain link sends no custom headers.
    event.preventDefault()
    void this.download(current, src)
  }

  private async download(session: Session, url: string): Promise<void> {
    const { signal } = session.abort
    session.download = 'pending'
    this.announcement = this.labels.downloading
    this.binding?.render()
    const result = await request(url, this.options, signal)
    const blob = result.ok ? await settled(result.response.blob()) : undefined
    if (signal.aborted) return
    if (blob) {
      this.keep(session, blob)
      session.download = 'idle'
      this.announcement = this.labels.downloaded
      const link = document.createElement('a')
      link.href = session.downloadUrl!
      link.download = session.file.name || this.labels.file
      link.click()
    } else {
      session.download = 'failed'
      this.announcement = this.labels.downloadFailed
    }
    this.binding?.render()
  }
}
