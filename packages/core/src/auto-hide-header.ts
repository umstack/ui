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
  if (scrollTop - anchorY >= delta) {
    hidden = true
    anchorY = scrollTop
  } else if (anchorY - scrollTop >= delta) {
    hidden = false
    anchorY = scrollTop
  }

  return { hidden, elevated, lastScrollTop: scrollTop, anchorY }
}

/** Finds the nearest vertically scrollable ancestor, falling back to `window`. */
export function findScrollContainer(element: HTMLElement): HTMLElement | Window {
  let parent = element.parentElement
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const overflowY = getComputedStyle(parent).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return parent
    }
    parent = parent.parentElement
  }
  return window
}

function readScrollTop(target: HTMLElement | Window): number {
  if (target === window) return window.scrollY || document.documentElement.scrollTop || 0
  return (target as HTMLElement).scrollTop
}

export class AutoHideHeaderController {
  private header: HTMLElement | undefined
  private scroller: HTMLElement | Window | undefined
  private state: AutoHideHeaderState = initialAutoHideState(0)
  private focusWithin = false
  private reducedMotion = false
  private stopMotion: (() => void) | undefined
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
    const opts = this.getOptions()
    const motion = createMediaQuery(reducedMotionQuery)
    this.reducedMotion = motion.getSnapshot()
    this.stopMotion = motion.subscribe(matches => {
      this.reducedMotion = matches
      this.evaluate()
    })

    const target = opts.scrollTarget
    if (target instanceof HTMLElement) this.scroller = target
    else if (target === 'nearest') this.scroller = findScrollContainer(header)
    else this.scroller = window

    this.focusWithin = header.contains(document.activeElement)
    this.state = initialAutoHideState(readScrollTop(this.scroller))
    this.scroller.addEventListener('scroll', this.handleScroll, { passive: true })
    header.addEventListener('focusin', this.handleFocusIn)
    header.addEventListener('focusout', this.handleFocusOut)
    this.applyAttributes()
  }

  disconnect() {
    this.scroller?.removeEventListener('scroll', this.handleScroll)
    this.header?.removeEventListener('focusin', this.handleFocusIn)
    this.header?.removeEventListener('focusout', this.handleFocusOut)
    this.stopMotion?.()
    this.stopMotion = undefined
    this.scroller = undefined
    this.header = undefined
  }

  sync() {
    if (!this.header) return
    const opts = this.getOptions()
    const desired = opts.scrollTarget instanceof HTMLElement
      ? opts.scrollTarget
      : opts.scrollTarget === 'nearest'
        ? findScrollContainer(this.header)
        : window
    if (desired !== this.scroller) {
      this.connect(this.header)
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

  private applyAttributes() {
    const header = this.header
    if (!header) return
    if (this.state.hidden) header.dataset.hidden = 'true'
    else delete header.dataset.hidden
    if (this.state.elevated) header.dataset.elevated = 'true'
    else delete header.dataset.elevated
  }
}
