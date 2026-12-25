import { encodeQrCode, qrCodeToSvgString } from './qr-encode.js'
import type { QrCodeEncoded, QrCodeLevel, QrCodeResult } from './qr-encode.js'

export type { QrCodeEncoded, QrCodeError, QrCodeLevel, QrCodeResult } from './qr-encode.js'

export interface QrCodeLabels {
  /** Default accessible name when `label` is omitted. */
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
  /** Quiet zone margin in modules on each side (default 4). */
  quietZone?: number
  /** Accessible name of the QR code graphic. */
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
}

const defaultQrLabels: QrCodeLabels = {
  defaultLabel: value => value ? `QR code for ${value}` : 'QR code',
  empty: 'Enter text to generate a QR code.',
  tooLong: maxBytes => `Text is too long for a QR code (maximum ${maxBytes.toLocaleString('en-US')} bytes at this level).`,
  download: 'Download SVG',
  downloaded: 'QR code downloaded.',
}

export function qrCodeLabels(labels?: Partial<QrCodeLabels>): QrCodeLabels {
  return { ...defaultQrLabels, ...labels }
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Manages DOM rendering and optional SVG download for QrCode across all adapters. */
export class QrCodeController {
  private abort: AbortController | undefined
  private lastSignature = ''
  private lastEncoded: QrCodeEncoded | undefined
  private frameEl: HTMLDivElement | undefined
  private captionEl: HTMLElement | undefined
  private actionsEl: HTMLDivElement | undefined
  private downloadBtn: HTMLButtonElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => QrCodeOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort

    const frame = document.createElement('div')
    frame.className = 'qr-code-frame'
    const caption = document.createElement('figcaption')
    caption.className = 'qr-code-caption'
    caption.hidden = true

    const actions = document.createElement('div')
    actions.className = 'qr-code-actions'
    actions.hidden = true
    const downloadBtn = document.createElement('button')
    downloadBtn.type = 'button'
    downloadBtn.className = 'qr-code-download'
    actions.append(downloadBtn)

    const status = document.createElement('p')
    status.className = 'qr-code-status'
    status.setAttribute('role', 'status')

    this.root.replaceChildren(frame, caption, actions, status)
    this.frameEl = frame
    this.captionEl = caption
    this.actionsEl = actions
    this.downloadBtn = downloadBtn
    this.statusEl = status

    downloadBtn.addEventListener('click', () => this.handleDownload(), { signal })
    this.lastSignature = ''
    this.sync()
  }

  disconnect() {
    this.abort?.abort()
    this.abort = undefined
    this.lastSignature = ''
    this.lastEncoded = undefined
  }

  sync() {
    if (!this.abort || !this.frameEl || !this.captionEl || !this.actionsEl || !this.downloadBtn || !this.statusEl) return
    const options = this.readOptions()
    const labels = qrCodeLabels(options.labels)
    const value = options.value ?? ''
    const level: QrCodeLevel = options.level ?? 'M'
    const size = Math.max(64, Math.round(options.size ?? 192))
    const quietZone = Math.max(0, Math.min(16, Math.round(options.quietZone ?? 4)))
    const accessibleLabel = options.label ?? labels.defaultLabel(value)
    const captionText = options.caption ?? ''

    this.root.style.setProperty('--qr-code-size', `${size}px`)
    this.root.dataset.level = level

    const encodeSig = `${level}\u0000${quietZone}\u0000${value}`
    let result: QrCodeResult | undefined
    if (encodeSig !== this.lastSignature) {
      this.lastSignature = encodeSig
      result = encodeQrCode(value, { level, quietZone })
      this.lastEncoded = result.ok ? result : undefined
      this.renderFrame(result, size, accessibleLabel, labels)
    } else if (this.lastEncoded) {
      const svg = this.frameEl.querySelector<SVGSVGElement>('svg.qr-code-svg')
      if (svg) {
        svg.setAttribute('width', String(size))
        svg.setAttribute('height', String(size))
        svg.setAttribute('aria-label', accessibleLabel)
      }
    } else {
      // Re-render error message in case labels changed.
      result = encodeQrCode(value, { level, quietZone })
      this.renderFrame(result, size, accessibleLabel, labels)
    }

    if (captionText) {
      this.captionEl.textContent = captionText
      this.captionEl.hidden = false
    } else {
      this.captionEl.textContent = ''
      this.captionEl.hidden = true
    }

    const canDownload = Boolean(options.showDownload && this.lastEncoded)
    this.actionsEl.hidden = !canDownload
    this.downloadBtn.textContent = labels.download
    this.downloadBtn.disabled = !this.lastEncoded
  }

  private renderFrame(result: QrCodeResult, size: number, accessibleLabel: string, labels: QrCodeLabels) {
    if (!this.frameEl) return
    if (!result.ok) {
      this.root.dataset.status = result.reason
      const message = document.createElement('p')
      message.className = 'qr-code-message'
      message.textContent = result.reason === 'empty' ? labels.empty : labels.tooLong(result.maxBytes)
      this.frameEl.replaceChildren(message)
      return
    }
    this.root.dataset.status = 'ready'
    this.root.dataset.version = String(result.version)

    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('class', 'qr-code-svg')
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', accessibleLabel)
    svg.setAttribute('width', String(size))
    svg.setAttribute('height', String(size))
    svg.setAttribute('viewBox', `0 0 ${result.viewBoxSize} ${result.viewBoxSize}`)
    svg.setAttribute('shape-rendering', 'crispEdges')

    const bg = document.createElementNS(SVG_NS, 'rect')
    bg.setAttribute('class', 'qr-code-bg')
    bg.setAttribute('width', String(result.viewBoxSize))
    bg.setAttribute('height', String(result.viewBoxSize))

    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('class', 'qr-code-modules')
    path.setAttribute('d', result.path)

    svg.append(bg, path)
    this.frameEl.replaceChildren(svg)
  }

  private handleDownload() {
    if (!this.lastEncoded || !this.statusEl) return
    const options = this.readOptions()
    const labels = qrCodeLabels(options.labels)
    const size = Math.max(64, Math.round(options.size ?? 192))
    const label = options.label ?? labels.defaultLabel(options.value ?? '')
    const styles = typeof getComputedStyle === 'function' ? getComputedStyle(this.root) : null
    const fg = styles?.getPropertyValue('--qr-code-fg').trim() || '#11181c'
    const bg = styles?.getPropertyValue('--qr-code-bg').trim() || '#ffffff'
    const svg = qrCodeToSvgString(this.lastEncoded, { size, foreground: fg, background: bg, label })

    options.onDownload?.(svg)
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try {
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = options.downloadName?.trim() || 'qr-code.svg'
        link.rel = 'noopener'
        document.body.append(link)
        link.click()
        link.remove()
        queueMicrotask(() => URL.revokeObjectURL(url))
      } catch {
        // Non-browser test environments (e.g., jsdom) may reject Blob object URLs.
      }
    }
    this.statusEl.textContent = labels.downloaded
  }
}
