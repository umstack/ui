export interface NativeDialogStub {
  /** Open modal dialogs, the top one last. */
  readonly modals: readonly HTMLDialogElement[]
  restore: () => void
}

let modals: HTMLDialogElement[] = []

/** jsdom has no `showModal()`, `show()` or `close()`. This adds them, with the queued `close` event of a browser. */
export function stubNativeDialog(): NativeDialogStub {
  const prototype = HTMLDialogElement.prototype
  const keys = ['showModal', 'show', 'close'] as const
  const originals = keys.map(key => [key, Object.getOwnPropertyDescriptor(prototype, key)] as const)
  modals = []
  const define = (key: typeof keys[number], value: (this: HTMLDialogElement, returnValue?: string) => void) =>
    Object.defineProperty(prototype, key, { configurable: true, writable: true, value })
  define('showModal', function () {
    this.open = true
    modals.push(this)
  })
  define('show', function () { this.open = true })
  define('close', function (value) {
    if (!this.open) return
    if (value !== undefined) this.returnValue = value
    this.open = false
    modals = modals.filter(dialog => dialog !== this)
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  })
  return {
    get modals() { return modals },
    restore() {
      modals = []
      for (const [key, original] of originals) {
        if (original) Object.defineProperty(prototype, key, original)
        else Reflect.deleteProperty(prototype, key)
      }
    },
  }
}

/**
 * Escape as a browser handles it: the key event on the focused element first. Unless the page prevented it, or it
 * belongs to text composition, the browser then asks the top modal dialog to close with a `cancel` event.
 */
export function pressEscape(init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true, ...init })
  const proceed = (document.activeElement ?? document.body).dispatchEvent(event)
  if (proceed && !event.isComposing) requestNativeClose()
  return event
}

/** The close request alone, as the Android back gesture sends it: there is no key event. */
export function requestNativeClose(): void {
  const top = modals.at(-1)
  if (top?.dispatchEvent(new Event('cancel', { cancelable: true }))) top.close()
}
