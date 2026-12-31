import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { getNumberFormatter } from './i18n/formatters.js'
import { adopt, createButton, createSvg, setAttribute, setText } from './media-dom.js'
import { encodeQrCode, qrCodeToSvgString } from './qr-encode.js'
import type { QrCodeLevel, QrCodeResult } from './qr-encode.js'

export type { QrCodeLevel } from './qr-encode.js'

export interface QrCodeLabels {
  /** Default accessible name when `label` is omitted. Says what the code holds. */
  defaultLabel: (value: string) => string
  empty: string
  tooLong: (maxBytes: number) => string
  download: string
  downloaded: string
}

export interface QrCodeOptions {
  /** Text, URL, or payload encoded in the QR code. */
  value: string
  /** Error correction level: L (7%), M (15%, default), Q (25%), H (30%). */
  level?: QrCodeLevel
  /** Rendered width and height in pixels (minimum 64, default 192). */
  size?: number
  /** Quiet zone margin in modules on each side (default 4). Scanners need 4; use less only next to a light margin. */
  quietZone?: number
  /** Accessible name of the QR code graphic. Say what the code opens; the default reads the value. */
  label?: string
  /** Optional visible caption shown below the QR code. */
  caption?: string
  /** Show a button to download the QR code as an SVG file. */
  showDownload?: boolean
  /** Filename used when downloading the SVG. Defaults to `qr-code.svg`. */
  downloadName?: string
  /** Called when the download button is activated. */
  onDownload?: (svg: string) => void
  labels?: Partial<QrCodeLabels>
  /** Language context. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

/** A name longer than this is a burden to listen to. */
const spokenValueLength = 200

export function qrCodeLabels(labels?: Partial<QrCodeLabels>, i18n: I18nContextValue = defaultI18nContext()): QrCodeLabels {
  const { t, locale } = i18n
  return {
    defaultLabel: value => {
      if (!value) return t('qrCode.label', 'QR code')
      const characters = Array.from(value)
      const spoken = characters.length > spokenValueLength ? `${characters.slice(0, spokenValueLength).join('')}…` : value
      return t('qrCode.labelFor', 'QR code for {value}', { value: spoken })
    },
    empty: t('qrCode.empty', 'Enter text to generate a QR code.'),
    tooLong: maxBytes => t('qrCode.tooLong', 'This text is too long for a QR code. Use up to {maxBytes} Latin letters, or fewer in other alphabets.',
      { maxBytes: getNumberFormatter(locale).format(maxBytes) }),
    download: t('qrCode.download', 'Download SVG'),
    downloaded: t('qrCode.downloaded', 'QR code downloaded.'),
    ...labels,
  }
}

// An adapter renders the code and the controller takes it over with the same input, so keep the last few results.
const recent = new Map<string, QrCodeResult>()

function encode(value: string, level: QrCodeLevel, quietZone: number | undefined): QrCodeResult {
  const key = `${level}\u0000${quietZone}\u0000${value}`
  const known = recent.get(key)
  if (known) return known
  const result = encodeQrCode(value, { level, quietZone })
  recent.set(key, result)
  if (recent.size > 8) recent.delete(recent.keys().next().value!)
  return result
}

function qrCodeSize(size: number | undefined): number {
  return Number.isFinite(size) ? Math.max(64, Math.round(size!)) : 192
}

/** Custom properties of the root element. */
export function qrCodeStyle(options: Pick<QrCodeOptions, 'size'>): Record<'--qr-code-size', string> {
  return { '--qr-code-size': `${qrCodeSize(options.size)}px` }
}

export interface QrCodeView {
  status: 'ready' | 'empty' | 'too-long'
  level: QrCodeLevel
  version: number | undefined
  size: number
  /** Accessible name of the picture. */
  label: string
  caption: string
  /** Width and height of the drawing in modules, with the quiet zone. */
  modules: number
  /** SVG path of the dark modules. Empty when there is no code. */
  path: string
  /** Shown instead of the picture when there is no code. */
  message: string
}

/** What a QR code shows, without a DOM, so that adapters can render it on the server. */
export function qrCodeView(options: QrCodeOptions): QrCodeView {
  const labels = qrCodeLabels(options.labels, options.i18n)
  const value = options.value ?? ''
  const level = options.level ?? 'M'
  const result = encode(value, level, options.quietZone)
  return {
    status: result.ok ? 'ready' : result.reason,
    level,
    version: result.ok ? result.version : undefined,
    size: qrCodeSize(options.size),
    label: options.label ?? labels.defaultLabel(value),
    caption: options.caption ?? '',
    modules: result.ok ? result.viewBoxSize : 0,
    path: result.ok ? result.path : '',
    message: result.ok ? '' : result.reason === 'empty' ? labels.empty : labels.tooLong(result.maxBytes),
  }
}

/** Fills or takes over the QR code, keeps it up to date, and offers the SVG download. */
export class QrCodeController {
  private abort: AbortController | undefined
  private frame!: HTMLDivElement
  private caption!: HTMLElement
  private actions!: HTMLDivElement
  private download!: HTMLButtonElement
  private announcement!: HTMLParagraphElement

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => QrCodeOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    this.frame = adopt(this.root, 'div', 'qr-code-frame')
    this.caption = adopt(this.root, 'figcaption', 'qr-code-caption')
    this.actions = adopt(this.root, 'div', 'qr-code-actions')
    this.download = this.actions.querySelector('button') ?? this.actions.appendChild(createButton('qr-code-download'))
    this.announcement = adopt(this.root, 'p', 'qr-code-status')
    this.announcement.setAttribute('role', 'status')
    this.download.addEventListener('click', () => this.save(), { signal: this.abort.signal })
    this.sync()
  }

  disconnect() {
    this.abort?.abort()
    this.abort = undefined
  }

  sync() {
    if (!this.abort) return
    const options = this.readOptions()
    const view = qrCodeView(options)
    this.root.style.setProperty('--qr-code-size', `${view.size}px`)
    setAttribute(this.root, 'data-status', view.status)
    setAttribute(this.root, 'data-level', view.level)
    setAttribute(this.root, 'data-version', view.version)
    if (view.path) this.renderCode(view)
    else this.renderMessage(view.message)
    setText(this.caption, view.caption)
    this.caption.hidden = !view.caption
    setText(this.download, qrCodeLabels(options.labels, options.i18n).download)
    this.actions.hidden = !options.showDownload || !view.path
  }

  private renderCode(view: QrCodeView) {
    let svg = this.frame.querySelector('svg.qr-code-svg')
    if (!svg) {
      svg = createSvg('svg', { class: 'qr-code-svg', role: 'img', 'shape-rendering': 'crispEdges' })
      svg.append(createSvg('rect', { class: 'qr-code-bg' }), createSvg('path', { class: 'qr-code-modules' }))
      this.frame.replaceChildren(svg)
    }
    setAttribute(svg, 'aria-label', view.label)
    setAttribute(svg, 'width', view.size)
    setAttribute(svg, 'height', view.size)
    setAttribute(svg, 'viewBox', `0 0 ${view.modules} ${view.modules}`)
    const background = svg.querySelector('.qr-code-bg')!
    setAttribute(background, 'width', view.modules)
    setAttribute(background, 'height', view.modules)
    setAttribute(svg.querySelector('.qr-code-modules')!, 'd', view.path)
  }

  private renderMessage(text: string) {
    let message = this.frame.querySelector('p.qr-code-message')
    if (!message) {
      message = document.createElement('p')
      message.className = 'qr-code-message'
      this.frame.replaceChildren(message)
    }
    setText(message, text)
  }

  private save() {
    const options = this.readOptions()
    const view = qrCodeView(options)
    const result = encode(options.value ?? '', view.level, options.quietZone)
    if (!result.ok) return
    const styles = getComputedStyle(this.root)
    const svg = qrCodeToSvgString(result, {
      size: view.size,
      label: view.label,
      foreground: styles.getPropertyValue('--qr-code-fg').trim() || undefined,
      background: styles.getPropertyValue('--qr-code-bg').trim() || undefined,
    })
    options.onDownload?.(svg)
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = options.downloadName?.trim() || 'qr-code.svg'
    document.body.append(link)
    link.click()
    link.remove()
    // Some browsers read the address only after this click has been handled.
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    this.announcement.textContent = qrCodeLabels(options.labels, options.i18n).downloaded
  }
}
