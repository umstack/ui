import { supportsToggleEventSource, type BrowserFeatureEnv } from './browser-features.js'

export interface ResolvedToggleSource {
  readonly source: Element | null
  readonly mode: 'native' | 'fallback'
}

export interface PopoverToggleDetails {
  readonly open: boolean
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
 * Prefers native `ToggleEvent.source` and falls back to a tracked trigger or active invoker.
 */
export function resolveToggleEventSource(
  event: Event,
  fallbackSource?: Element | null,
  options: { forceFallback?: boolean; popupId?: string } = {},
): ResolvedToggleSource {
  const nativeSource = !options.forceFallback
    ? (event as ToggleEvent & { source?: Element | null }).source
    : undefined
  if (nativeSource instanceof Element) {
    return { source: nativeSource, mode: 'native' }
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
      if (!candidate) return
      if (candidate.getAttribute('popovertarget') === this.popup.id || candidate.getAttribute('commandfor') === this.popup.id) {
        this.lastSource = candidate
      }
    }

    // Track clicks and keyboard activations in capture phase so fallback knows the invoker before toggle fires.
    scope.addEventListener('click', recordInvoker, { capture: true, signal })
    scope.addEventListener('keydown', event => {
      const key = (event as KeyboardEvent).key
      if (key === 'Enter' || key === ' ') recordInvoker(event)
    }, { capture: true, signal })

    this.popup.addEventListener('toggle', event => {
      const open = (event as ToggleEvent).newState === 'open'
      const resolved = resolveToggleEventSource(event, this.lastSource ?? this.activeSource, {
        forceFallback: this.options.forceFallback,
        popupId: this.popup.id,
      })

      if (open) {
        this.syncTrigger(this.activeSource, false)
        this.activeSource = resolved.source
        this.syncTrigger(this.activeSource, true)
      } else {
        const previous = resolved.source ?? this.activeSource
        this.syncTrigger(this.activeSource, false)
        this.syncTrigger(previous, false)
        this.activeSource = null
        this.lastSource = null
        if (this.options.restoreFocus && previous instanceof HTMLElement && previous.isConnected) {
          previous.focus({ preventScroll: true })
        }
      }

      this.options.onToggle?.({
        open,
        source: open ? this.activeSource : (resolved.source ?? this.lastSource),
        mode: resolved.mode,
      })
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
