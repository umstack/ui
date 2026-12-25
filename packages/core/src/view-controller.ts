import { CopyController } from './copy-button.js'
import type { CopyState } from './copy-button.js'
import { h, renderView } from './view.js'
import type { View, ViewElement } from './view.js'

export interface CopyLabels {
  copied: string
  copyFailed: string
}

/** What a view shows besides its options. A server uses the defaults. */
export interface ViewState {
  copyState?: CopyState
  /** Text of the live region. */
  message?: string
}

/** Shared life of the components that show a view: it takes over server markup, updates it, and copies text. */
export abstract class ViewController<Options> {
  protected connected = false
  protected copyState: CopyState = 'idle'
  protected message = ''
  private copier: CopyController | undefined
  private events: AbortController | undefined
  private textToCopy = ''

  constructor(
    protected readonly root: HTMLElement,
    protected readonly readOptions: () => Options,
  ) {}

  /** The view for the current options and state. */
  protected abstract view(): View
  /** Adds listeners. They end with the signal. */
  protected abstract listen(signal: AbortSignal): void
  /** Runs after each update of the DOM. */
  protected updated(): void {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.events = new AbortController()
    this.listen(this.events.signal)
    this.sync()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.events?.abort()
    this.copier?.dispose()
    this.copier = undefined
    this.copyState = 'idle'
  }

  sync(): void {
    if (!this.connected) return
    renderView(this.root, this.view())
    this.updated()
  }

  protected announce(message: string): void {
    // The same text again is no change for a live region.
    this.message = message === this.message ? `${message}\u00a0` : message
  }

  protected find<T extends HTMLElement>(className: string): T | null {
    return this.root.querySelector<T>(`.${className}`)
  }

  /** Copies the text as it is now, also when the content changes while the clipboard works. */
  protected copy(text: string, labels: () => CopyLabels, onCopy?: (text: string) => void): void {
    this.textToCopy = text
    const finish = (message: string) => {
      this.announce(message)
      this.sync()
    }
    this.copier ??= new CopyController({
      text: () => this.textToCopy,
      disabled: () => !this.textToCopy,
      onStateChange: state => {
        this.copyState = state
        this.sync()
      },
      onCopy: copied => {
        finish(labels().copied)
        onCopy?.(copied)
      },
      onCopyError: () => finish(labels().copyFailed),
    })
    this.copier.copy()
  }
}

export function copyButtonView(
  className: string,
  copyState: CopyState | undefined,
  labels: CopyLabels & { copy: string },
  attributes: { hidden?: boolean; disabled?: boolean } = {},
): ViewElement {
  return h(
    'button',
    { type: 'button', class: className, 'data-copied': copyState === 'copied' ? 'true' : undefined, ...attributes },
    copyState === 'copied' ? labels.copied : copyState === 'error' ? labels.copyFailed : labels.copy,
  )
}

export function statusView(className: string, message: string | undefined): ViewElement {
  return h('span', { class: className, role: 'status', 'aria-live': 'polite' }, message)
}
