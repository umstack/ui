import { supportsToggleEventSource, type BrowserFeatureEnv } from './browser-features.js'

export interface ResolvedToggleSource {
  readonly source: Element | null
  readonly mode: 'native' | 'fallback'
}

export interface PopoverToggleDetails {
  readonly open: boolean
  /** The button that opened the popover, also when it closes. `null` when no button did. */
  readonly source: Element | null
  readonly mode: 'native' | 'fallback'
}

export interface PopoverSourceTrackerOptions {
  /** Force the click/activeElement fallback even if ToggleEvent.source is supported. */
  forceFallback?: boolean
  /** Restore focus to the invoking trigger when the popover closes (default: false). */
  restoreFocus?: boolean
  /** Keep aria-expanded and data-open synchronized on tracked triggers (default: true). */
  syncTriggerAria?: boolean
  env?: BrowserFeatureEnv
  onToggle?: (details: PopoverToggleDetails) => void
}

/**
 * Resolves the element that invoked a popover toggle event.
 * Where the browser has `ToggleEvent.source` its answer is final, also when it is `null` because code or
 * light dismiss toggled the popover. Otherwise uses the tracked trigger or the focused invoker.
 */
export function resolveToggleEventSource(
  event: Event,
  fallbackSource?: Element | null,
  options: { forceFallback?: boolean; popupId?: string } = {},
): ResolvedToggleSource {
  if (!options.forceFallback && 'source' in event) {
    return { source: event.source instanceof Element ? event.source : null, mode: 'native' }
  }
  if (fallbackSource instanceof Element) {
    return { source: fallbackSource, mode: 'fallback' }
  }
  const target = event.target instanceof Element ? event.target : null
  const doc = target?.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
  const active = doc?.activeElement
  const popupId = options.popupId ?? target?.id
  if (
    active instanceof Element
    && popupId
    && (active.getAttribute('popovertarget') === popupId || active.getAttribute('commandfor') === popupId)
  ) {
    return { source: active, mode: 'fallback' }
  }
  return { source: null, mode: 'fallback' }
}

/**
 * Tracks which button opened a shared popover across multiple invokers.
 * Uses `ToggleEvent.source` natively where available, with a delegated trigger
 * fallback for browsers that omit `ToggleEvent.source`.
 */
export class PopoverSourceTracker {
  private lastSource: Element | null = null
  private activeSource: Element | null = null
  private activeMode: ResolvedToggleSource['mode'] = 'fallback'
  private abort: AbortController | null = null
  private readonly options: PopoverSourceTrackerOptions

  constructor(private readonly popup: HTMLElement, options: PopoverSourceTrackerOptions = {}) {
    this.options = options
  }

  get mode(): 'native' | 'fallback' {
    return !this.options.forceFallback && supportsToggleEventSource(this.options.env)
      ? 'native'
      : 'fallback'
  }

  get source(): Element | null {
    return this.activeSource
  }

  /** Record a programmatic trigger before calling `showPopover({ source })`. */
  recordSource(trigger: Element | null): void {
    this.lastSource = trigger
  }

  connect(scope: Document | Element = this.popup.ownerDocument): () => void {
    this.disconnect()
    this.abort = new AbortController()
    const { signal } = this.abort

    const recordInvoker = (event: Event) => {
      if (!(event.target instanceof Element) || !this.popup.id) return
      const candidate = event.target.closest<Element>('[popovertarget], [commandfor]')
      if (!candidate || candidate.getAttribute('popovertargetaction') === 'hide' || candidate.getAttribute('command') === 'hide-popover') return
      if (candidate.getAttribute('popovertarget') === this.popup.id || candidate.getAttribute('commandfor') === this.popup.id) {
        this.lastSource = candidate
      }
    }

    // Capture, so the invoker is known before `toggle` fires. Keyboard activation also sends a click.
    scope.addEventListener('click', recordInvoker, { capture: true, signal })

    this.popup.addEventListener('toggle', event => {
      const open = (event as ToggleEvent).newState === 'open'
      if (open) {
        const { source, mode } = resolveToggleEventSource(event, this.lastSource, {
          forceFallback: this.options.forceFallback,
          popupId: this.popup.id,
        })
        this.lastSource = null
        this.syncTrigger(this.activeSource, false)
        this.activeSource = source
        this.activeMode = mode
        this.syncTrigger(source, true)
        this.options.onToggle?.({ open, source, mode })
        return
      }

      // The opener, not the button that closed it: that one may sit inside the popover and is hidden by now.
      const opener = this.activeSource
      this.activeSource = null
      this.lastSource = null
      this.syncTrigger(opener, false)
      // Focus that already moved elsewhere on the page stays there.
      const focused = this.popup.ownerDocument.activeElement
      const focusIsLost = !focused || focused === this.popup.ownerDocument.body || this.popup.contains(focused)
      if (this.options.restoreFocus && focusIsLost && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true })
      }
      this.options.onToggle?.({ open, source: opener, mode: this.activeMode })
    }, { signal })

    return () => this.disconnect()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = null
    this.syncTrigger(this.activeSource, false)
    this.activeSource = null
    this.lastSource = null
  }

  private syncTrigger(trigger: Element | null, open: boolean): void {
    if (this.options.syncTriggerAria === false || !trigger) return
    trigger.setAttribute('aria-expanded', String(open))
    if (open) trigger.setAttribute('data-open', 'true')
    else trigger.removeAttribute('data-open')
  }
}
