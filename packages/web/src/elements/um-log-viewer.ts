import { LogViewerController } from '@umstack/core'
import type { LogEntry, LogLevel, LogViewerLabels, LogViewerOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels, LogViewerOptions } from '@umstack/core'

/**
 * Interactive log viewer with level filters, search, details, and follow-end tailing.
 * Fires `um-levels-change`, `um-query-change`, `um-follow-change`, and `um-copy`.
 *
 * A page from a server can have the log as text inside the element, so that it is there without scripts.
 */
export class UmLogViewer extends HTMLElement {
  static observedAttributes = [
    'text', 'label', 'aria-labelledby', 'query', 'default-query', 'follow', 'default-follow',
    'show-line-numbers', 'show-timestamps', 'wrap-lines', 'hide-copy-button',
  ]

  private _entries: readonly LogEntry[] | undefined
  private _levels: readonly LogLevel[] | undefined
  private _defaultLevels: readonly LogLevel[] | undefined
  private _labels: Partial<LogViewerLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: LogViewerController | undefined

  get entries(): readonly LogEntry[] | undefined { return this._entries }
  set entries(next: readonly LogEntry[] | undefined) { this._entries = next; this.patch() }

  get levels(): readonly LogLevel[] | undefined { return this._levels }
  set levels(next: readonly LogLevel[] | undefined) { this._levels = next; this.patch() }

  get defaultLevels(): readonly LogLevel[] | undefined { return this._defaultLevels }
  set defaultLevels(next: readonly LogLevel[] | undefined) { this._defaultLevels = next; this.patch() }

  get labels(): Partial<LogViewerLabels> | undefined { return this._labels }
  set labels(next: Partial<LogViewerLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['entries', 'levels', 'defaultLevels', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = takeContent(this, 'text', 'section', 'log-viewer')
      this.controller = new LogViewerController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback() { this.patch() }

  private optBool(name: string): boolean | undefined {
    if (!this.hasAttribute(name)) return undefined
    const raw = this.getAttribute(name)?.toLowerCase()
    return raw !== 'false'
  }

  private options(): LogViewerOptions {
    return {
      entries: this._entries,
      text: this.getAttribute('text') ?? undefined,
      label: this.getAttribute('label') ?? undefined,
      levels: this._levels,
      defaultLevels: this._defaultLevels,
      query: this.getAttribute('query') ?? undefined,
      defaultQuery: this.getAttribute('default-query') ?? undefined,
      follow: this.optBool('follow'),
      defaultFollow: this.optBool('default-follow'),
      showLineNumbers: this.optBool('show-line-numbers'),
      showTimestamps: this.optBool('show-timestamps'),
      wrapLines: this.optBool('wrap-lines'),
      hideCopyButton: this.hasAttribute('hide-copy-button') && this.getAttribute('hide-copy-button') !== 'false',
      labels: this._labels,
      i18n: getElementI18n(this),
      onLevelsChange: levels => { this.emit('um-levels-change', { levels }) },
      onQueryChange: query => { this.emit('um-query-change', { query }) },
      onFollowChange: follow => { this.emit('um-follow-change', { follow }) },
      onCopy: text => { this.emit('um-copy', { text }) },
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    this.controller?.sync()
  }
}
