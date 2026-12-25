import { Announcer } from './announcer.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'
import type { PopoverPlacement } from './types.js'

/** A selector uses its first visible match, so a desktop and a mobile copy can share one step. */
export type TourTarget = string | Element | (() => Element | null | undefined)

export interface TourStep {
  target: TourTarget
  title: string
  content?: string
  /** Preferred side. `left` and `right` swap in right-to-left layouts. Another side is used when there is no room. */
  placement?: PopoverPlacement
}

/** `missing` means that nothing could be shown, so the user has not seen the tour. */
export type TourEndReason = 'completed' | 'skipped' | 'escape' | 'missing' | 'programmatic'

export interface TourEndDetails {
  reason: TourEndReason
  /** The `version` option, unchanged. Store it to know what the user has already seen. */
  version: string | undefined
  /** Index of the last step shown, or -1. */
  index: number
}

interface GuideOptions {
  /** Always owned by the application. Nothing opens by itself. */
  open?: boolean
  version?: string
  onOpenChange?: (open: boolean) => void
  /** Runs once after the tour or hint closed and focus returned. */
  onEnd?: (details: TourEndDetails) => void
}

export interface ProductTourOptions extends GuideOptions {
  steps?: readonly TourStep[]
  previousLabel?: string
  nextLabel?: string
  doneLabel?: string
  skipLabel?: string
  formatProgress?: (current: number, total: number) => string
  disableAnimation?: boolean
  /** Runs for every step shown, including the first. */
  onStepChange?: (index: number, step: TourStep) => void
}

export interface FeatureHintOptions extends GuideOptions {
  target?: TourTarget
  title?: string
  content?: string
  placement?: PopoverPlacement
  closeLabel?: string
  disableAnimation?: boolean
}

export interface ProductTourView {
  /** False while there is no step to show, even when the owner asked to open. */
  open: boolean
  first: boolean
  last: boolean
  title: string
  content: string
  progress: string
  titleId: string
  progressId: string
  contentId: string
  labelledBy: string
  describedBy: string | undefined
  previousLabel: string
  nextLabel: string
  skipLabel: string
}

/** Position in the tour. Renderers read it through `productTourView` or `featureHintView`. */
export class ProductTourState {
  index = -1
  /** Steps whose element was visible at the last move. */
  available: readonly number[] = []
  constructor(readonly id: string) {}
}

export function productTourView(state: ProductTourState, options: ProductTourOptions): ProductTourView {
  const step = options.steps?.[state.index]
  const position = state.available.indexOf(state.index)
  const total = state.available.length
  const last = position === total - 1
  const titleId = `${state.id}-title`
  const progressId = `${state.id}-progress`
  const contentId = `${state.id}-content`
  return {
    open: Boolean(options.open && step),
    first: position <= 0,
    last,
    title: step?.title ?? '',
    content: step?.content ?? '',
    progress: step ? options.formatProgress?.(position + 1, total) ?? `Step ${position + 1} of ${total}` : '',
    titleId, progressId, contentId,
    labelledBy: titleId,
    describedBy: step?.content ? `${progressId} ${contentId}` : progressId,
    previousLabel: options.previousLabel || 'Back',
    nextLabel: last ? options.doneLabel || 'Done' : options.nextLabel || 'Next',
    skipLabel: options.skipLabel || 'Skip tour',
  }
}

/** A hint is a tour with one step that never moves focus or scrolls the page. */
export function featureHintTour(options: FeatureHintOptions): ProductTourOptions {
  const { target, title = '', content, placement, closeLabel, ...rest } = options
  return { ...rest, steps: target ? [{ target, title, content, placement }] : [], doneLabel: closeLabel || 'Got it' }
}

export function featureHintView(state: ProductTourState, options: FeatureHintOptions): ProductTourView {
  const view = productTourView(state, featureHintTour(options))
  return {
    ...view,
    labelledBy: view.title ? view.titleId : view.contentId,
    describedBy: view.title && view.content ? view.contentId : undefined,
  }
}

interface Box { left: number; top: number; width: number; height: number }
type Side = PopoverPlacement

const cardGap = 12
const viewportMargin = 8
const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

/** Physical viewport coordinates. Tries the preferred side, the opposite one, then the rest. */
export function placeTourCard(
  target: Box, card: { width: number; height: number }, viewport: { width: number; height: number },
  placement: PopoverPlacement = 'bottom', rtl = false, clamp = true,
): { left: number; top: number; side: Side } {
  const preferred = rtl && (placement === 'left' || placement === 'right') ? opposite[placement] : placement
  const room: Record<Side, number> = {
    top: target.top - card.height,
    bottom: viewport.height - target.top - target.height - card.height,
    left: target.left - card.width,
    right: viewport.width - target.left - target.width - card.width,
  }
  const sides: Side[] = [preferred, opposite[preferred], 'bottom', 'top', 'right', 'left']
  const side = sides.find(candidate => room[candidate] >= cardGap + viewportMargin) ?? (room.top > room.bottom ? 'top' : 'bottom')
  let left = target.left + (target.width - card.width) / 2
  let top = target.top + (target.height - card.height) / 2
  if (side === 'top') top = target.top - card.height - cardGap
  else if (side === 'bottom') top = target.top + target.height + cardGap
  else if (side === 'left') left = target.left - card.width - cardGap
  else left = target.left + target.width + cardGap
  if (clamp) {
    left = Math.max(viewportMargin, Math.min(left, viewport.width - card.width - viewportMargin))
    top = Math.max(viewportMargin, Math.min(top, viewport.height - card.height - viewportMargin))
  }
  return { left, top, side }
}

function isVisible(element: Element): boolean {
  if (!element.isConnected) return false
  const { width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0 && getComputedStyle(element).visibility === 'visible'
}

function resolveTarget(target: TourTarget, doc: Document): Element | undefined {
  if (typeof target === 'string') return [...doc.querySelectorAll(target)].find(isVisible)
  const element = typeof target === 'function' ? target() : target
  return element && isVisible(element) ? element : undefined
}

/**
 * Target lookup, position, focus, Escape and end events. Renderers own the nodes and call `commit`
 * after each render. The card's buttons only need `data-tour-action`.
 */
export class ProductTourController {
  private options: ProductTourOptions = {}
  private signal: AbortSignal | undefined
  /** Listeners and observers that exist only while the tour runs. */
  private run: AbortController | undefined
  private observer: ResizeObserver | undefined
  private announcer: Announcer | undefined
  private target: Element | undefined
  private previousFocus: HTMLElement | undefined
  private entering: { focus: boolean } | undefined
  private reason: TourEndReason = 'programmatic'
  private frame: number | undefined
  private shown = false

  constructor(readonly state: ProductTourState, readonly root: HTMLElement, private render: () => void, private passive = false) {}

  connect(signal: AbortSignal) {
    if (signal.aborted) return
    this.signal = signal
    this.root.addEventListener('click', event => {
      const action = event.target instanceof Element ? event.target.closest('[data-tour-action]')?.getAttribute('data-tour-action') : undefined
      if (action === 'next') this.move(1)
      else if (action === 'previous') this.move(-1)
      else if (action === 'skip') this.requestClose('skipped')
    }, { signal })
    signal.addEventListener('abort', () => { if (this.run) this.stop() }, { once: true })
  }

  /** Apply the latest options to the browser. Call after the rendered nodes are in place. */
  commit(options: ProductTourOptions) {
    this.options = options
    if (!this.signal || this.signal.aborted) return
    if (!this.run) {
      if (options.open) this.start()
      return
    }
    if (!options.open) {
      const details: TourEndDetails = { reason: this.reason, version: options.version, index: this.state.index }
      this.stop()
      options.onEnd?.(details)
      return
    }
    if (this.state.index < 0) return
    const step = options.steps?.[this.state.index]
    if (!step) {
      this.recover()
      return
    }
    // A re-render may have replaced the element.
    this.follow(resolveTarget(step.target, this.root.ownerDocument) ?? this.target)
    if (this.entering && !this.root.hidden) this.present(step, this.entering.focus)
    else this.schedule()
  }

  requestClose(reason: TourEndReason) {
    if (!this.run) return
    this.reason = reason
    this.options.onOpenChange?.(false)
  }

  private get card() { return this.root.querySelector<HTMLElement>('.product-tour-card')! }

  private start() {
    const doc = this.root.ownerDocument
    const view = doc.defaultView!
    this.run = new AbortController()
    const { signal } = this.run
    this.reason = 'programmatic'
    this.previousFocus = doc.activeElement instanceof HTMLElement && doc.activeElement !== doc.body ? doc.activeElement : undefined
    doc.addEventListener('keydown', event => this.key(event), { signal })
    const schedule = () => this.schedule()
    // Capture also hears scrolling containers, whose scroll events do not bubble.
    view.addEventListener('scroll', schedule, { signal, capture: true, passive: true })
    view.addEventListener('resize', schedule, { signal })
    if (typeof ResizeObserver !== 'undefined') this.observer = new ResizeObserver(schedule)
    // The page around the element can move it without resizing it.
    this.observer?.observe(doc.body)
    this.observer?.observe(this.card)
    const available = this.lookup()
    if (available[0] === undefined) this.requestClose('missing')
    else this.enter(available[0], available, !this.passive)
  }

  private stop() {
    const { root, previousFocus } = this
    const doc = root.ownerDocument
    this.run?.abort()
    this.run = undefined
    this.observer?.disconnect()
    this.observer = undefined
    this.announcer?.dispose()
    this.announcer = undefined
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.target = undefined
    this.entering = undefined
    this.previousFocus = undefined
    // The page stays usable, so focus may already be somewhere the user chose.
    const active = doc.activeElement
    const returnFocus = root.contains(active) || (!this.passive && (!active || active === doc.body))
    if (this.shown && root.isConnected) root.hidePopover?.()
    this.shown = false
    this.state.index = -1
    this.state.available = []
    if (returnFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  }

  private lookup(): number[] {
    const doc = this.root.ownerDocument
    return (this.options.steps ?? []).flatMap((step, index) => resolveTarget(step.target, doc) ? [index] : [])
  }

  private enter(index: number, available: readonly number[], focus: boolean) {
    this.state.index = index
    this.state.available = available
    this.entering = { focus }
    this.render()
  }

  private move(direction: 1 | -1) {
    const { state } = this
    if (!this.run || state.index < 0) return
    this.reason = 'programmatic'
    const finish = direction === 1 && state.available.at(-1) === state.index
    const available = this.lookup()
    const next = direction === 1
      ? available.find(index => index > state.index)
      : available.filter(index => index < state.index).at(-1)
    if (finish || (direction === 1 && next === undefined)) this.requestClose('completed')
    else if (next !== undefined) this.enter(next, available, false)
  }

  /** The element went away while its step was open: go on with the nearest step that still has one. */
  private recover() {
    const available = this.lookup()
    const { index } = this.state
    const next = available.find(candidate => candidate > index) ?? available.filter(candidate => candidate < index).at(-1)
    if (next !== undefined) {
      this.enter(next, available, false)
      return
    }
    this.target = undefined
    this.state.index = -1
    this.render()
    this.requestClose('missing')
  }

  private follow(target: Element | undefined) {
    if (target === this.target) return
    if (this.target) this.observer?.unobserve(this.target)
    this.target = target
    if (target) this.observer?.observe(target)
  }

  private present(step: TourStep, focus: boolean) {
    this.entering = undefined
    const { root, card, target } = this
    if (!this.shown) {
      this.shown = true
      root.showPopover?.()
    }
    if (this.passive) {
      // A live region that appears together with its text is often not read.
      this.announcer ??= new Announcer()
      this.announcer.announce([step.title, step.content].filter(Boolean).join('. '))
    } else {
      const still = this.options.disableAnimation || createMediaQuery(reducedMotionQuery).getSnapshot()
      const tall = (target?.getBoundingClientRect().height ?? 0) > window.innerHeight
      target?.scrollIntoView?.({ block: tall ? 'start' : 'center', inline: 'nearest', behavior: still ? 'instant' : 'smooth' })
      if (focus) card.focus({ preventScroll: true })
      // Back disappears on the first step and Skip on the last. Focus must not disappear with them.
      else if (root.ownerDocument.activeElement?.closest('.product-tour-actions [hidden]') && card.contains(root.ownerDocument.activeElement)) {
        card.querySelector<HTMLElement>('[data-tour-action="next"]')?.focus({ preventScroll: true })
      }
    }
    this.place()
    if (!this.passive) this.options.onStepChange?.(this.state.index, step)
  }

  private schedule() {
    if (this.frame !== undefined || !this.shown) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      this.place()
    })
  }

  private place() {
    const step = this.options.steps?.[this.state.index]
    if (!this.run || !this.shown || !step || this.entering) return
    if (!this.target || !isVisible(this.target)) {
      const target = resolveTarget(step.target, this.root.ownerDocument)
      if (!target) {
        this.recover()
        return
      }
      this.follow(target)
    }
    const { root, card } = this
    const rect = this.target!.getBoundingClientRect()
    // Layout size, because the opening animation scales the card.
    const size = { width: card.offsetWidth, height: card.offsetHeight }
    const viewport = { width: root.ownerDocument.documentElement.clientWidth, height: window.innerHeight }
    const onScreen = rect.bottom > 0 && rect.top < viewport.height && rect.right > 0 && rect.left < viewport.width
    // The tour card stays reachable when the user scrolls away. A hint leaves together with its element.
    const { left, top, side } = placeTourCard(
      rect, size, viewport, step.placement, getComputedStyle(root).direction === 'rtl', !this.passive || onScreen,
    )
    card.style.left = `${left}px`
    card.style.top = `${top}px`
    card.dataset.side = side
    const ring = root.querySelector<HTMLElement>('.product-tour-ring')
    if (ring) {
      ring.style.left = `${rect.left}px`
      ring.style.top = `${rect.top}px`
      ring.style.width = `${rect.width}px`
      ring.style.height = `${rect.height}px`
    }
  }

  private key(event: KeyboardEvent) {
    // Escape during IME composition only cancels the composition. Safari reports that through keyCode 229.
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    // The page stays usable: an open dialog, popover, menu or suggestion list there closes first.
    const owner = event.target instanceof Element && !this.root.contains(event.target)
      ? event.target.closest('dialog[open], [popover], [aria-haspopup][aria-expanded="true"], [role="combobox"][aria-expanded="true"]')
      : null
    if (owner && !owner.contains(this.root)) return
    event.preventDefault()
    this.requestClose('escape')
  }
}
