import { QrCodeController } from '@umstack/core'
import type { QrCodeLabels, QrCodeLevel, QrCodeOptions } from '@umstack/core'
import '@umstack/core/css/qr-code'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeOptions, QrCodeResult } from '@umstack/core'

function parseLevel(raw: string | null): QrCodeLevel | undefined {
  return raw === 'L' || raw === 'M' || raw === 'Q' || raw === 'H' ? raw : undefined
}

function parseNum(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Generates an accessible SVG QR code from `value`.
 * Fires `um-download` with `{ svg }` when download is triggered.
 */
export class UmQrCode extends HTMLElement {
  static observedAttributes = ['value', 'level', 'size', 'quiet-zone', 'label', 'caption', 'show-download', 'download-name']

  private _value: string | undefined
  private _labels: Partial<QrCodeLabels> | undefined
  private root: HTMLElement | undefined
  private controller: QrCodeController | undefined
  private stopI18n: (() => void) | undefined

  get value(): string { return this._value ?? this.getAttribute('value') ?? '' }
  set value(v: string) { this._value = v; this.controller?.sync() }

  get level(): QrCodeLevel | undefined { return parseLevel(this.getAttribute('level')) }
  set level(v: QrCodeLevel | undefined) {
    if (v === undefined) this.removeAttribute('level')
    else this.setAttribute('level', v)
  }

  get size(): number | undefined { return parseNum(this.getAttribute('size')) }
  set size(v: number | undefined) {
    if (v === undefined) this.removeAttribute('size')
    else this.setAttribute('size', String(v))
  }

  get quietZone(): number | undefined { return parseNum(this.getAttribute('quiet-zone')) }
  set quietZone(v: number | undefined) {
    if (v === undefined) this.removeAttribute('quiet-zone')
    else this.setAttribute('quiet-zone', String(v))
  }

  get label(): string | undefined { return this.getAttribute('label') ?? undefined }
  set label(v: string | undefined) {
    if (v === undefined) this.removeAttribute('label')
    else this.setAttribute('label', v)
  }

  get caption(): string | undefined { return this.getAttribute('caption') ?? undefined }
  set caption(v: string | undefined) {
    if (v === undefined) this.removeAttribute('caption')
    else this.setAttribute('caption', v)
  }

  get showDownload(): boolean { return this.hasAttribute('show-download') }
  set showDownload(v: boolean) { this.toggleAttribute('show-download', Boolean(v)) }

  get downloadName(): string | undefined { return this.getAttribute('download-name') ?? undefined }
  set downloadName(v: string | undefined) {
    if (v === undefined) this.removeAttribute('download-name')
    else this.setAttribute('download-name', v)
  }

  get labels(): Partial<QrCodeLabels> | undefined { return this._labels }
  set labels(v: Partial<QrCodeLabels> | undefined) { this._labels = v; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['value', 'level', 'size', 'quietZone', 'label', 'caption', 'showDownload', 'downloadName', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('figure')
      this.root.className = 'qr-code'
      this.append(this.root)
      this.controller = new QrCodeController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null) {
    if (name === 'value') this._value = value ?? ''
    this.controller?.sync()
  }

  private options(): QrCodeOptions {
    return {
      value: this.value,
      level: this.level,
      size: this.size,
      quietZone: this.quietZone,
      label: this.label,
      caption: this.caption,
      showDownload: this.showDownload,
      downloadName: this.downloadName,
      labels: this._labels,
      i18n: getElementI18n(this),
      onDownload: svg => {
        this.dispatchEvent(new CustomEvent('um-download', { detail: { svg }, bubbles: true, composed: true }))
      },
    }
  }
}
