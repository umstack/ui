import { observeElementSize } from './element-size.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'

/** Every string the carousel shows or announces. Override entries to localize it. */
export interface CarouselLabels {
  /** Announced role of the region. */
  carousel: string
  /** Announced role of each slide. */
  slide: string
  /** Name of the scrollable area. */
  viewport: string
  previous: string
  next: string
  start: string
  stop: string
  /** Name of the group of slide indicators. */
  indicators: string
  /** Names one slide or a range of visible slides. Positions start at 1. */
  position: (first: number, last: number, count: number) => string
}

export interface CarouselOptions {
  /** Zero-based first visible slide, owned by the parent. */
  index?: number
  defaultIndex?: number
  /** Reports the first visible slide after a button, key, swipe, or rotation. */
  onIndexChange?: (index: number) => void
  /** Names the region. Describe the content; do not include the word "carousel". */
  label: string
  /** Overrides the --carousel-slides-per-view custom property. Defaults to 1. */
  slidesPerView?: number
  /** Slides to move at a time, up to the number fully visible, which is the default. */
  slidesPerMove?: number
  /** Lets previous and next continue past the ends. */
  loop?: boolean
  /** Rotates slides and renders a pause button. Off by default. */
  autoplay?: boolean
  /** Milliseconds between rotations. Defaults to 6000. */
  autoplayInterval?: number
  hideControls?: boolean
  hideIndicators?: boolean
  disableAnimation?: boolean
  labels?: Partial<CarouselLabels>
}

export interface CarouselSlideOptions {
  /** Names the slide. Defaults to its position, such as "2 of 5". */
  label?: string
}

const defaultLabels: CarouselLabels = {
  carousel: 'carousel',
  slide: 'slide',
  viewport: 'Slides',
  previous: 'Previous slide',
  next: 'Next slide',
  start: 'Start slide rotation',
  stop: 'Stop slide rotation',
  indicators: 'Choose slide to display',
  position: (first, last, count) => first === last ? `${first} of ${count}` : `${first} to ${last} of ${count}`,
}

export function carouselLabels(labels?: Partial<CarouselLabels>): CarouselLabels {
  return { ...defaultLabels, ...labels }
}

/** Inline custom property for the root. Undefined keeps the stylesheet or consumer value. */
export function carouselStyle({ slidesPerView }: Pick<CarouselOptions, 'slidesPerView'>): Record<'--carousel-slides-per-view', string | undefined> {
  const valid = slidesPerView !== undefined && Number.isFinite(slidesPerView)
  return { '--carousel-slides-per-view': valid ? String(Math.max(1, slidesPerView)) : undefined }
}

export const carouselPreviousIcon = 'm15 6-6 6 6 6'
export const carouselNextIcon = 'm9 6 6 6-6 6'
export const carouselPlayIcon = 'M8 5v14l11-7z'
export const carouselPauseIcon = 'M7 5h3v14H7zM14 5h3v14h-3z'

/** First slide of every reachable position, ending with the last full view. */
export function carouselStops(count: number, perView: number, perMove: number): number[] {
  if (count < 1) return []
  const last = Math.max(0, Math.ceil(count - perView))
  const stops: number[] = []
  for (let stop = 0; stop < last; stop += perMove) stops.push(stop)
  stops.push(last)
  return stops
}

/** The stop that shows a slide: the last one at or before it. */
export function carouselStopFor(stops: readonly number[], index: number): number {
  let result = stops[0] ?? 0
  for (const stop of stops) if (stop <= index) result = stop
  return result
}

const settleDelay = 150
const rejectDelay = 250

function setAttribute(element: Element, name: string, value: string | undefined): void {
  if (value === undefined) element.removeAttribute(name)
  else if (element.getAttribute(name) !== value) element.setAttribute(name, value)
}

/**
 * Drives native carousel markup. The adapter renders the region, buttons, viewport,
 * and slides; this controller owns the position, scrolling, indicators, and rotation.
 * Adapters render the controls hidden, so the slides stay a plain scrolling list
 * until connect() makes the controls work.
 * State survives disconnect() and connect().
 */
export class CarouselController {
  private index: number | undefined
  /** Follows the uncontrolled slide when siblings are added or removed before it. */
  private anchor: HTMLElement | undefined
  /** Whether the default slide has existed yet. Slides can arrive in batches. */
  private reached = false
  /** Slide names written here, to tell them from names the author set. */
  private readonly written = new WeakMap<Element, string>()
  private slides: HTMLElement[] = []
  private stops: number[] = []
  private perView = 1
  private position = 0
  private aligned: number | undefined
  private layout: string | undefined
  /** Destination of a scroll this controller started and has not seen finish. */
  private scrollingTo: number | undefined
  private announced: HTMLElement | undefined
  private playing: boolean | undefined
  private hovered = false
  private focused = false
  private rotation: { key: string; timer: ReturnType<typeof setTimeout> } | undefined
  private settleTimer: ReturnType<typeof setTimeout> | undefined
  private alignTimer: ReturnType<typeof setTimeout> | undefined
  private listeners: AbortController | undefined
  private cleanup: (() => void)[] = []

  private readonly viewport: HTMLElement

  /** Construct after the markup exists; the root and viewport must stay the same elements. */
  constructor(
    private readonly root: HTMLElement,
    private readonly options: () => CarouselOptions,
  ) {
    this.viewport = this.part('viewport')!
  }

  connect(): void {
    this.disconnect()
    this.listeners = new AbortController()
    const { signal } = this.listeners
    const { viewport } = this
    const passive = { signal, passive: true }

    this.root.addEventListener('click', event => this.click(event), { signal })
    this.root.addEventListener('focusin', event => this.focusIn(event), { signal })
    this.root.addEventListener('focusout', event => this.focusOut(event), { signal })
    this.root.addEventListener('pointerenter', () => this.hold('hovered', true), { signal })
    this.root.addEventListener('pointerleave', () => this.hold('hovered', false), { signal })
    viewport.addEventListener('keydown', event => this.keydown(event), { signal })
    viewport.addEventListener('scrollend', () => this.settle(), { signal })
    if (!('onscrollend' in window)) {
      viewport.addEventListener('scroll', () => {
        clearTimeout(this.settleTimer)
        this.settleTimer = setTimeout(() => this.settle(), settleDelay)
      }, passive)
    }
    // A media query can change the slide count while the viewport keeps its width.
    window.addEventListener('resize', () => this.resize(), passive)
    // Once the reader takes over, wherever the scroll ends is their choice.
    for (const name of ['wheel', 'touchmove', 'pointerdown'] as const) {
      viewport.addEventListener(name, () => { this.scrollingTo = undefined }, passive)
    }

    const observer = new MutationObserver(() => this.sync())
    observer.observe(viewport, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-label', 'aria-label'] })
    this.cleanup = [
      () => observer.disconnect(),
      // Covers responsive slide counts and carousels revealed inside a tab or dialog.
      observeElementSize(viewport, () => this.resize()),
      createMediaQuery(reducedMotionQuery).subscribe(reduced => {
        if (!reduced) return
        this.playing = false
        this.sync()
      }),
    ]
    this.sync()
    this.layout = this.readLayout()
  }

  disconnect(): void {
    this.listeners?.abort()
    this.listeners = undefined
    this.cleanup.splice(0).forEach(run => run())
    clearTimeout(this.rotation?.timer)
    clearTimeout(this.settleTimer)
    clearTimeout(this.alignTimer)
    this.rotation = undefined
    this.aligned = undefined
    this.scrollingTo = undefined
    this.hovered = false
    this.focused = false
  }

  /** Apply the current options and slides. Call after every render. */
  sync(): void {
    if (!this.listeners) return
    const options = this.options()
    const labels = carouselLabels(options.labels)
    const slides = Array.from(this.viewport.querySelectorAll<HTMLElement>('.carousel-slide')).filter(slide => this.owns(slide))
    const changed = slides.length !== this.slides.length || slides.some((slide, index) => slide !== this.slides[index])
    this.slides = slides
    this.measure(options)

    if (options.index === undefined) {
      // A server-rendered list may already be scrolled before the first connection.
      this.index ??= this.viewport.scrollLeft === 0 ? options.defaultIndex ?? 0 : this.nearestStop()
      const moved = changed && this.anchor ? slides.indexOf(this.anchor) : -1
      if (moved !== -1) this.index = moved
    }
    const requested = options.index ?? this.index ?? 0
    const index = Number.isFinite(requested) ? Math.max(0, Math.floor(requested)) : 0
    const previous = this.position
    this.position = carouselStopFor(this.stops, index)
    this.reached ||= index < slides.length
    this.anchor = this.reached ? slides[Math.min(index, slides.length - 1)] : undefined

    this.syncSlides(labels)
    this.syncControls(options, labels)
    this.syncIndicators(labels)
    this.syncRotation(options, labels)
    // An unchanged position means the owner rejected the slide the reader scrolled to.
    if (this.aligned !== this.position && (this.position !== previous || !this.hidesFocus())) this.align(changed)
  }

  /** Height changes, such as an image loading, must not interrupt a swipe. */
  private resize(): void {
    this.sync()
    const layout = this.readLayout()
    if (layout === this.layout) return
    this.layout = layout
    this.align(true)
  }

  private readLayout(): string { return `${this.viewport.clientWidth}:${this.perView}` }

  private part(name: string): HTMLElement | undefined {
    return Array.from(this.root.querySelectorAll<HTMLElement>(`.carousel-${name}`)).find(node => this.owns(node))
  }

  /** Slides can contain another carousel. */
  private owns(node: Element): boolean { return node.closest('.carousel') === this.root }

  private measure({ slidesPerMove }: CarouselOptions): void {
    const value = Number.parseFloat(getComputedStyle(this.root).getPropertyValue('--carousel-slides-per-view'))
    this.perView = Number.isFinite(value) ? Math.max(1, value) : 1
    // A longer move would skip slides that nothing else can bring into view.
    const visible = Math.floor(this.perView)
    const perMove = Math.floor(slidesPerMove ?? visible)
    this.stops = carouselStops(this.slides.length, this.perView, perMove >= 1 ? Math.min(visible, perMove) : 1)
  }

  private name(labels: CarouselLabels, stop: number): string {
    const count = this.slides.length
    const last = Math.min(count, stop + Math.floor(this.perView))
    return (last === stop + 1 && this.authoredName(this.slides[stop])) || labels.position(stop + 1, last, count)
  }

  private authoredName(slide: HTMLElement | undefined): string | undefined {
    if (slide?.dataset.label) return slide.dataset.label
    const name = slide?.getAttribute('aria-label')
    return name && name !== this.written.get(slide!) ? name : undefined
  }

  private syncSlides(labels: CarouselLabels): void {
    const stops = new Set(this.stops)
    this.slides.forEach((slide, index) => {
      setAttribute(slide, 'aria-roledescription', labels.slide)
      const name = this.authoredName(slide)
      if (slide.dataset.label || !name) {
        const written = name ?? labels.position(index + 1, index + 1, this.slides.length)
        setAttribute(slide, 'aria-label', written)
        this.written.set(slide, written)
      }
      setAttribute(slide, 'data-snap', stops.has(index) ? '' : 'none')
    })
    const { viewport } = this
    setAttribute(this.root, 'aria-roledescription', labels.carousel)
    setAttribute(viewport, 'aria-label', labels.viewport)
    // One page never scrolls, so it must not add an empty tab stop.
    const scrolls = this.stops.length > 1
    if (scrolls || document.activeElement !== viewport) setAttribute(viewport, 'tabindex', scrolls ? '0' : undefined)
    setAttribute(this.root, 'data-static', scrolls ? undefined : '')
    this.announce(labels)
  }

  /** Native scrolling changes no text, so a live region names the new slide. */
  private announce(labels: CarouselLabels): void {
    const first = this.announced === undefined
    const slide = this.slides[this.position]
    if (slide === this.announced) return
    this.announced = slide
    const status = this.part('status')
    if (!status) return
    const count = this.slides.length
    const name = this.name(labels, this.position)
    const position = labels.position(this.position + 1, Math.min(count, this.position + Math.floor(this.perView)), count)
    status.textContent = first || !slide || this.rotating ? '' : name === position ? position : `${name}, ${position}`
  }

  private syncControls(options: CarouselOptions, labels: CarouselLabels): void {
    const hidden = this.stops.length < 2
    const at = this.stops.indexOf(this.position)
    const focused = document.activeElement
    for (const [name, blocked] of [['previous', at <= 0], ['next', at === this.stops.length - 1]] as const) {
      const button = this.part(name)
      if (!button) continue
      setAttribute(button, 'aria-label', labels[name])
      // aria-disabled keeps focus on the button when the reader reaches an end.
      setAttribute(button, 'aria-disabled', blocked && !options.loop ? 'true' : undefined)
      this.setHidden(button, hidden, focused)
    }
  }

  private syncIndicators(labels: CarouselLabels): void {
    const group = this.part('indicators')
    if (!group) return
    const focused = document.activeElement
    setAttribute(group, 'aria-label', labels.indicators)
    this.setHidden(group, this.stops.length < 2, focused)
    while (group.children.length > this.stops.length) {
      const extra = group.lastElementChild!
      const hadFocus = extra === focused
      extra.remove()
      if (hadFocus && !group.hidden) (group.lastElementChild as HTMLElement | null)?.focus()
    }
    while (group.children.length < this.stops.length) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'carousel-indicator'
      group.append(button)
    }
    this.stops.forEach((stop, index) => {
      const button = group.children[index]!
      const current = stop === this.position
      setAttribute(button, 'aria-label', this.name(labels, stop))
      setAttribute(button, 'aria-disabled', current ? 'true' : undefined)
      setAttribute(button, 'aria-current', current ? 'true' : undefined)
    })
  }

  /** Hiding a focused control would drop focus to the page, so the viewport takes it. */
  private setHidden(control: HTMLElement, hidden: boolean, focused: Element | null): void {
    if (control.hidden === hidden) return
    if (hidden && control.contains(focused)) {
      this.viewport.tabIndex = -1
      this.viewport.focus({ preventScroll: true })
    }
    control.hidden = hidden
  }

  private get rotating(): boolean { return Boolean(this.playing && !this.hovered && !this.focused && this.stops.length > 1) }

  private syncRotation(options: CarouselOptions, labels: CarouselLabels): void {
    const button = this.part('rotation')
    // Without the button there is no way to stop the movement.
    if (!options.autoplay || !button) this.playing = undefined
    else this.playing ??= !createMediaQuery(reducedMotionQuery).getSnapshot()
    if (button) {
      setAttribute(button, 'aria-label', this.playing ? labels.stop : labels.start)
      setAttribute(button, 'data-playing', this.playing ? '' : undefined)
      this.setHidden(button, this.stops.length < 2, document.activeElement)
    }
    const interval = options.autoplayInterval !== undefined && options.autoplayInterval > 0 ? options.autoplayInterval : 6000
    const key = this.rotating ? `${interval}:${this.position}` : undefined
    if (key === this.rotation?.key) return
    clearTimeout(this.rotation?.timer)
    this.rotation = key === undefined ? undefined : { key, timer: setTimeout(() => this.rotate(), interval) }
  }

  private rotate(): void {
    this.rotation = undefined
    if (!document.hidden) this.request(this.neighbor(1, true))
    // Restarts the timer when a controlled owner keeps the same slide.
    this.sync()
  }

  private stopRotation(): void {
    if (!this.playing) return
    this.playing = false
    this.sync()
  }

  private hold(kind: 'hovered' | 'focused', value: boolean): void {
    if (this[kind] === value) return
    this[kind] = value
    this.sync()
  }

  private neighbor(step: 1 | -1, wrap: boolean): number {
    const count = this.stops.length
    const at = this.stops.indexOf(this.position) + step
    return this.stops[wrap ? (at + count) % count : Math.min(count - 1, Math.max(0, at))] ?? 0
  }

  private request(index: number): void {
    if (index === this.position) return
    const options = this.options()
    if (options.index === undefined) {
      this.index = index
      this.reached = true
      this.anchor = this.slides[index]
      this.sync()
    }
    options.onIndexChange?.(index)
  }

  private click(event: Event): void {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null
    if (event.defaultPrevented || !button || !this.owns(button) || this.viewport.contains(button)) return
    if (button === this.part('rotation')) {
      this.playing = !this.playing
      // Pressing start is explicit, so the pointer and focus on this button do not hold it.
      this.hovered = false
      this.focused = false
      this.sync()
      return
    }
    // Safari does not focus a pressed button, so the press itself takes over.
    this.stopRotation()
    if (button.getAttribute('aria-disabled') === 'true') return
    const loop = Boolean(this.options().loop)
    if (button === this.part('previous')) this.request(this.neighbor(-1, loop))
    else if (button === this.part('next')) this.request(this.neighbor(1, loop))
    else {
      const at = Array.from(this.part('indicators')?.children ?? []).indexOf(button)
      if (at !== -1) this.request(this.stops[at]!)
    }
  }

  private keydown(event: KeyboardEvent): void {
    // Keys belong to the slide's own controls unless the viewport itself has focus.
    if (event.target !== this.viewport || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const rtl = this.rtl
    const target = event.key === 'Home' ? this.stops[0]
      : event.key === 'End' ? this.stops.at(-1)
        : event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? this.neighbor(1, false)
          : event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? this.neighbor(-1, false) : undefined
    if (target === undefined) return
    event.preventDefault()
    this.request(target)
  }

  private focusIn(event: FocusEvent): void {
    const target = event.target as Element
    if (target === this.part('rotation')) {
      this.hold('focused', true)
      return
    }
    // The carousel pattern leaves rotation stopped until the reader restarts it.
    this.stopRotation()
    const at = this.slides.findIndex(slide => slide.contains(target))
    if (at === -1 || (at >= this.position && at + 1 <= this.position + this.perView)) return
    // Moving under a pressed pointer would lose the click.
    if (!target.matches(':focus-visible')) return
    this.request(carouselStopFor(this.stops, at))
    // The browser also scrolls to the focused control; settle on the slide after it.
    this.alignLater(0)
  }

  private focusOut(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node) || !this.root.contains(event.relatedTarget)) this.hold('focused', false)
  }

  private get rtl(): boolean { return getComputedStyle(this.root).direction === 'rtl' }

  /** Distance from the start edge. Layout offsets ignore transforms from an animating ancestor. */
  private offset(index: number): number {
    const first = this.slides[0]
    const slide = this.slides[index]
    if (!first || !slide) return 0
    const start = (node: HTMLElement) => node.offsetLeft + (this.rtl ? node.offsetWidth : 0)
    const { viewport } = this
    return Math.min(Math.abs(start(slide) - start(first)), Math.max(0, viewport.scrollWidth - viewport.clientWidth))
  }

  private align(instant = false): void {
    clearTimeout(this.alignTimer)
    const { viewport } = this
    const first = this.aligned === undefined
    this.aligned = this.position
    const offset = this.offset(this.position)
    // A scroll that is still heading elsewhere has to be replaced even if it has not moved yet.
    const pending = this.scrollingTo !== undefined && this.scrollingTo !== this.position
    if (!pending && Math.abs(Math.abs(viewport.scrollLeft) - offset) < 2) return
    this.scrollingTo = this.position
    // The stylesheet animates scrollLeft, and turns that off for reduced motion.
    if (first || instant) viewport.style.scrollBehavior = 'auto'
    viewport.scrollLeft = this.rtl ? -offset : offset
    if (first || instant) viewport.style.scrollBehavior = ''
  }

  /** Skipped when the position became `settled`, where the browser already snapped. */
  private alignLater(delay: number, settled?: number): void {
    clearTimeout(this.alignTimer)
    this.alignTimer = setTimeout(() => {
      if (this.position === settled) return
      if (!this.hidesFocus()) this.align()
    }, delay)
  }

  /** Whether showing the current position would scroll the focused control out of view. */
  private hidesFocus(): boolean {
    const focused = this.slides.findIndex(slide => slide.contains(document.activeElement))
    return focused !== -1 && (focused < this.position || focused >= this.position + this.perView)
  }

  private nearestStop(): number {
    const scrolled = Math.abs(this.viewport.scrollLeft)
    let nearest = this.position
    let distance = Math.abs(this.offset(nearest) - scrolled)
    for (const stop of this.stops) {
      const candidate = Math.abs(this.offset(stop) - scrolled)
      if (candidate < distance) { nearest = stop; distance = candidate }
    }
    return nearest
  }

  /** Adopt the slide where native scrolling came to rest. */
  private settle(): void {
    clearTimeout(this.settleTimer)
    if (this.viewport.clientWidth === 0) return
    const nearest = this.nearestStop()
    // An interrupted animation can end before the scroll that replaced it.
    if (this.scrollingTo !== undefined && this.scrollingTo !== nearest) return
    this.scrollingTo = undefined
    if (nearest === this.position) return
    this.stopRotation()
    this.aligned = nearest
    this.request(nearest)
    // A controlled owner that keeps its index gets the matching slide back.
    this.alignLater(rejectDelay, nearest)
  }
}
