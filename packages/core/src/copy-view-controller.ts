import { CopyController } from './copy-button.js'
import type { CopyState } from './copy-button.js'
import { h } from './view.js'
import type { ViewElement } from './view.js'
import { ViewController } from './view-controller.js'

export interface CopyLabels {
  copied: string
  copyFailed: string
}

/** What a view shows besides its options. A server uses the defaults. */
export interface CopyViewState {
  copyState?: CopyState
  /** Text of the live region. */
  message?: string
}

/** A view with copy buttons and one live region. */
export abstract class CopyViewController<Options> extends ViewController<Options> {
  protected copyState: CopyState = 'idle'
  protected message = ''
  private copier: CopyController | undefined
  private textToCopy = ''

  override disconnect(): void {
    super.disconnect()
    this.copier?.dispose()
    this.copier = undefined
    this.copyState = 'idle'
  }

  protected announce(message: string): void {
    // The same text again is no change for a live region.
    this.message = message === this.message ? `${message}\u00a0` : message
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
    { type: 'button', class: className, 'data-copied': copyState === 'copied', ...attributes },
    copyState === 'copied' ? labels.copied : copyState === 'error' ? labels.copyFailed : labels.copy,
  )
}

export function statusView(className: string, message: string | undefined): ViewElement {
  return h('span', { class: className, role: 'status', 'aria-live': 'polite' }, message)
}
