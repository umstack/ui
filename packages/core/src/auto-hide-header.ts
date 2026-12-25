import { findScrollContainer, guardCoveredFocus, readScrollTop } from './focus-clearance.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'

export type AutoHideScrollTarget = 'window' | 'nearest' | HTMLElement

export interface AutoHideHeaderOptions {
  /** Scroll distance from the top before the header can hide (px). Defaults to 48. */
  threshold?: number
  /** Minimum directional scroll distance before toggling visibility (px). Defaults to 8. */
  delta?: number
  /** Scroll container to observe: "window", "nearest" scrollable ancestor, or an element. Defaults to "window". */
  scrollTarget?: AutoHideScrollTarget
  /** Disable auto-hiding while keeping sticky styling. */
  disabled?: boolean
  /** Render a bottom hairline border. */
  bordered?: boolean
  /** Apply translucent backdrop blur over scrolling content. */
  blurred?: boolean
  /** Called whenever hidden state changes. */
  onHiddenChange?: (hidden: boolean) => void
}

export interface AutoHideHeaderState {
  hidden: boolean
  elevated: boolean
  lastScrollTop: number
  anchorY: number
}

export interface AutoHideScrollInput {
  scrollTop: number
  threshold?: number
  delta?: number
  focusWithin: boolean
  reducedMotion: boolean
  disabled?: boolean
}

export function initialAutoHideState(scrollTop = 0): AutoHideHeaderState {
  const safe = Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0
  return {
    hidden: false,
    elevated: safe > 0,
    lastScrollTop: safe,
    anchorY: safe,
  }
}

/**
 * Pure state transition for an auto-hiding sticky header.
 * Guarantees visibility when reduced motion is preferred, when focus is inside
 * the header, when disabled, or when near the top of the scroll container.
 */
export function nextAutoHideState(state: AutoHideHeaderState, input: AutoHideScrollInput): AutoHideHeaderState {
  const scrollTop = Number.isFinite(input.scrollTop) ? Math.max(0, input.scrollTop) : 0
  const threshold = input.threshold !== undefined && Number.isFinite(input.threshold)
    ? Math.max(0, input.threshold)
    : 48
  const delta = input.delta !== undefined && Number.isFinite(input.delta)
    ? Math.max(0, input.delta)
    : 8
  const elevated = scrollTop > 0

  if (input.reducedMotion || input.focusWithin || input.disabled) {
    return { hidden: false, elevated, lastScrollTop: scrollTop, anchorY: scrollTop }
  }

  if (scrollTop <= threshold) {
    return { hidden: false, elevated, lastScrollTop: scrollTop, anchorY: scrollTop }
  }

  const movingDown = scrollTop > state.lastScrollTop
  const movingUp = scrollTop < state.lastScrollTop

  // Reset anchor whenever scroll direction reverses.
  let anchorY = state.anchorY
  if (movingDown && state.lastScrollTop < anchorY) {
    anchorY = state.lastScrollTop
  } else if (movingUp && state.lastScrollTop > anchorY) {
    anchorY = state.lastScrollTop
  }

  let hidden = state.hidden
  // Losing focus or new options also land here; only movement may change the header.
  if (!movingDown && !movingUp) return { hidden, elevated, lastScrollTop: scrollTop, anchorY }
  if (scrollTop - anchorY >= delta) {
    hidden = true
    anchorY = scrollTop
  } else if (anchorY - scrollTop >= delta) {
    hidden = false
    anchorY = scrollTop
  }

  return { hidden, elevated, lastScrollTop: scrollTop, anchorY }
}

export class AutoHideHeaderController {
  private header: HTMLElement | undefined
  private scroller: HTMLElement | Window | undefined
  private state: AutoHideHeaderState = initialAutoHideState(0)
  private focusWithin = false
  private reducedMotion = false
  private stopMotion: (() => void) | undefined
  private stopGuard: (() => void) | undefined
  private readonly getOptions: () => AutoHideHeaderOptions
  private readonly handleScroll: () => void
  private readonly handleFocusIn: () => void
  private readonly handleFocusOut: (event: FocusEvent) => void

  constructor(getOptions: () => AutoHideHeaderOptions) {
    this.getOptions = getOptions
    this.handleScroll = () => this.evaluate()
    this.handleFocusIn = () => {
      this.focusWithin = true
      this.evaluate()
    }
    this.handleFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null
      this.focusWithin = Boolean(next && this.header?.contains(next))
      this.evaluate()
    }
  }

  get hidden(): boolean {
    return this.state.hidden
  }

  connect(header: HTMLElement) {
    this.disconnect()
    this.header = header
    const motion = createMediaQuery(reducedMotionQuery)
    this.reducedMotion = motion.getSnapshot()
    this.stopMotion = motion.subscribe(matches => {
      this.reducedMotion = matches
      this.evaluate()
    })

    this.scroller = this.wantedScroller(header)

    this.focusWithin = header.contains(document.activeElement)
    this.state = initialAutoHideState(readScrollTop(this.scroller))
    this.scroller.addEventListener('scroll', this.handleScroll, { passive: true })
    header.addEventListener('focusin', this.handleFocusIn)
    header.addEventListener('focusout', this.handleFocusOut)
    this.stopGuard = guardCoveredFocus(this.scroller, target => this.coveredBy(target))
    this.applyAttributes()
  }

  disconnect() {
    this.scroller?.removeEventListener('scroll', this.handleScroll)
    this.header?.removeEventListener('focusin', this.handleFocusIn)
    this.header?.removeEventListener('focusout', this.handleFocusOut)
    this.stopMotion?.()
    this.stopMotion = undefined
    this.stopGuard?.()
    this.stopGuard = undefined
    this.scroller = undefined
    this.header = undefined
  }

  sync() {
    if (!this.header) return
    if (this.wantedScroller(this.header) !== this.scroller) {
      const wasHidden = this.state.hidden
      this.connect(this.header)
      // The new container starts with the header shown.
      if (wasHidden) this.getOptions().onHiddenChange?.(false)
      return
    }
    this.evaluate()
  }

  evaluate() {
    if (!this.header || !this.scroller) return
    const opts = this.getOptions()
    const prevHidden = this.state.hidden
    this.state = nextAutoHideState(this.state, {
      scrollTop: readScrollTop(this.scroller),
      threshold: opts.threshold,
      delta: opts.delta,
      focusWithin: this.focusWithin,
      reducedMotion: this.reducedMotion,
      disabled: opts.disabled,
    })
    this.applyAttributes()
    if (this.state.hidden !== prevHidden) {
      opts.onHiddenChange?.(this.state.hidden)
    }
  }

  private wantedScroller(header: HTMLElement): HTMLElement | Window {
    const target = this.getOptions().scrollTarget
    if (target instanceof HTMLElement) return target
    return target === 'nearest' ? findScrollContainer(header) : window
  }

  /** Tabbing backwards scrolls up, which brings the header back over the focused element. */
  private coveredBy(target: HTMLElement) {
    const { header } = this
    if (!header || this.state.hidden || header.contains(target)) return
    // Only what follows the header scrolls under it.
    if (!(header.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) return
    const bar = header.getBoundingClientRect()
    const rect = target.getBoundingClientRect()
    if (rect.right <= bar.left || rect.left >= bar.right) return
    return { header: header.offsetHeight || bar.height, footer: 0, margin: 8 }
  }

  private applyAttributes() {
    const header = this.header
    if (!header) return
    if (this.state.hidden) header.dataset.hidden = 'true'
    else delete header.dataset.hidden
    if (this.state.elevated) header.dataset.elevated = 'true'
    else delete header.dataset.elevated
  }
}
