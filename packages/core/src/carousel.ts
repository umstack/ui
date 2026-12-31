import { LiveStatus } from './live-status.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { observeElementSize } from './element-size.js'
import type { I18nContextValue } from './i18n/context.js'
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
  /** Names one slide or a range of visible slides, from 1. With loop, last is below first when the range wraps. */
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
  /** Continues past both ends without rewinding. Needs more slides than fit in one view. */
  loop?: boolean
  /** Defaults to horizontal. The --carousel-block-size custom property sets the height of a vertical one. */
  orientation?: 'horizontal' | 'vertical'
  /** Lets a mouse drag the slides. Off by default, because it replaces selecting text with the mouse. */
  mouseDrag?: boolean
  /** Rotates slides and renders a pause button. Off by default. */
  autoplay?: boolean
  /** Milliseconds between rotations. Defaults to 6000. */
  autoplayInterval?: number
  hideControls?: boolean
  hideIndicators?: boolean
  disableAnimation?: boolean
  labels?: Partial<CarouselLabels>
  i18n?: I18nContextValue
}

export interface CarouselSlideOptions {
  /** Names the slide. Defaults to its position, such as "2 of 5". */
  label?: string
  /** Image URL for the slide's indicator. Without one the indicator is a dot. */
  thumbnail?: string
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

export function carouselLabels(labels?: Partial<CarouselLabels>, i18n?: I18nContextValue): CarouselLabels {
  if (!i18n) return { ...defaultLabels, ...labels }
  return {
    carousel: labels?.carousel ?? i18n.t('carousel.carousel', defaultLabels.carousel),
    slide: labels?.slide ?? i18n.t('carousel.slide', defaultLabels.slide),
    viewport: labels?.viewport ?? i18n.t('carousel.viewport', defaultLabels.viewport),
    previous: labels?.previous ?? i18n.t('carousel.previous', defaultLabels.previous),
    next: labels?.next ?? i18n.t('carousel.next', defaultLabels.next),
    start: labels?.start ?? i18n.t('carousel.start', defaultLabels.start),
    stop: labels?.stop ?? i18n.t('carousel.stop', defaultLabels.stop),
    indicators: labels?.indicators ?? i18n.t('carousel.indicators', defaultLabels.indicators),
    position: labels?.position ?? ((first, last, count) => (
      first === last
        ? i18n.t('carousel.positionSingle', '{first} of {count}', { first, count })
        : i18n.t('carousel.positionRange', '{first} to {last} of {count}', { first, last, count })
    )),
  }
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

/** First slide of every reachable position. Ends with the last full view, or wraps past the last slide when endless. */
export function carouselStops(count: number, perView: number, perMove: number, endless = false): number[] {
  if (count < 1) return []
  const last = endless ? count - 1 : Math.max(0, Math.ceil(count - perView))
  const stops: number[] = []
  for (let stop = 0; stop < last; stop += perMove) stops.push(stop)
  if (!endless || last % perMove === 0) stops.push(last)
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
/** A press that moves less than this stays a click. */
const dragThreshold = 5
/** The mouse belongs to these, not to dragging. */
const undraggable = 'input, textarea, select, audio, video, iframe, [draggable="true"], [role="slider"], [contenteditable]:not([contenteditable="false"])'

const focusable = 'a[href], button, input, select, textarea, summary, audio[controls], video[controls], iframe, [tabindex]'

/** Always positive, unlike the remainder operator. */
function modulo(value: number, count: number): number { return ((value % count) + count) % count }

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
  /** Slides this controller made focusable. */
  private readonly scrollers = new WeakSet<Element>()
  private slides: HTMLElement[] = []
  private stops: number[] = []
  private perView = 1
  private position = 0
  private vertical = false
  private endless = false
  private aligned: number | undefined
  private layout: string | undefined
  /** Destination of a scroll this controller started and has not seen finish. */
  private scrollingTo: number | undefined
  /** Where a scroll that has not arrived was last seen. */
  private restedAt: number | undefined
  private announced: HTMLElement | undefined
  private readonly live = new LiveStatus()
  /** Slide shown first in an endless ring. CSS order moves the slides; the DOM never changes. */
  private start: number | undefined
  /** Which way round the ring the reader asked to reach a slide. */
  private heading: { to: number; step: 1 | -1 } | undefined
  private drag: { pointer: number; pressed: number; from: number; active: boolean } | undefined
  /** Whether the click that ends a drag still has to be ignored. */
  private dragged = false
  private touching = false
  private playing: boolean | undefined
  private hovered = false
  private focused = false
  private rotation: { key: string; timer: ReturnType<typeof setTimeout> } | undefined
  private settleTimer: ReturnType<typeof setTimeout> | undefined
  private alignTimer: ReturnType<typeof setTimeout> | undefined
  private clickTimer: ReturnType<typeof setTimeout> | undefined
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
    viewport.addEventListener('click', event => {
      if (!this.dragged) return
      this.dragged = false
      event.preventDefault()
      event.stopPropagation()
    }, { signal, capture: true })
    viewport.addEventListener('pointerdown', event => this.press(event), { signal })
    window.addEventListener('pointermove', event => this.pull(event), { signal })
    for (const name of ['pointerup', 'pointercancel'] as const) window.addEventListener(name, event => this.release(event), { signal })
    // The browser would otherwise drag a copy of the image or link.
    viewport.addEventListener('dragstart', event => { if (this.drag) event.preventDefault() }, { signal })
    this.root.addEventListener('focusin', event => this.focusIn(event), { signal })
    this.root.addEventListener('focusout', event => this.focusOut(event), { signal })
    this.root.addEventListener('pointerenter', () => this.hold('hovered', true), { signal })
    this.root.addEventListener('pointerleave', () => this.hold('hovered', false), { signal })
    viewport.addEventListener('keydown', event => this.keydown(event), { signal })
    viewport.addEventListener('scrollend', () => this.settle(), { signal })
    if (!('onscrollend' in window)) {
      const wait = () => {
        clearTimeout(this.settleTimer)
        // A finger that holds still has not let go of the slides yet.
        if (!this.touching) this.settleTimer = setTimeout(() => this.settle(), settleDelay)
      }
      viewport.addEventListener('scroll', wait, passive)
      viewport.addEventListener('touchstart', () => { this.touching = true; clearTimeout(this.settleTimer) }, passive)
      for (const name of ['touchend', 'touchcancel'] as const) {
        viewport.addEventListener(name, event => { this.touching = event.touches.length > 0; wait() }, passive)
      }
    }
    // A media query can change the slide count while the viewport keeps its width.
    window.addEventListener('resize', () => this.sync(), passive)
    // Once the reader takes over, wherever the scroll ends is their choice.
    for (const name of ['wheel', 'touchmove', 'pointerdown'] as const) {
      viewport.addEventListener(name, () => { this.scrollingTo = undefined }, passive)
    }

    const observer = new MutationObserver(records => {
      if (records.some(record => record.attributeName !== 'style') || !this.ordered) this.sync()
    })
    observer.observe(viewport, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-label', 'data-thumbnail', 'aria-label', 'style'] })
    this.cleanup = [
      () => observer.disconnect(),
      // Covers responsive slide counts and carousels revealed inside a tab or dialog.
      observeElementSize(viewport, () => this.sync()),
      createMediaQuery(reducedMotionQuery).subscribe(reduced => {
        if (!reduced) return
        this.playing = false
        this.sync()
      }),
    ]
    this.sync()
  }

  disconnect(): void {
    this.listeners?.abort()
    this.listeners = undefined
    this.cleanup.splice(0).forEach(run => run())
    clearTimeout(this.rotation?.timer)
    clearTimeout(this.settleTimer)
    clearTimeout(this.alignTimer)
    clearTimeout(this.clickTimer)
    this.live.clear()
    this.rotation = undefined
    this.drag = undefined
    this.dragged = false
    this.touching = false
    this.root.removeAttribute('data-dragging')
    this.resumeSnap()
    this.restedAt = undefined
    this.aligned = undefined
    this.scrollingTo = undefined
    this.hovered = false
    this.focused = false
  }

  /** Apply the current options and slides. Call after every render. */
  sync(): void {
    if (!this.listeners) return
    const options = this.options()
    const labels = carouselLabels(options.labels, options.i18n)
    const slides = Array.from(this.viewport.querySelectorAll<HTMLElement>('.carousel-slide')).filter(slide => this.owns(slide))
    const changed = slides.length !== this.slides.length || slides.some((slide, index) => slide !== this.slides[index])
    const shown = this.aligned === undefined ? undefined : this.slides[this.aligned]
    const settled = this.aligned === this.position
    this.slides = slides
    this.measure(options)
    // Height changes, such as an image loading, must not interrupt a swipe.
    const layout = `${this.extent}:${this.perView}:${this.vertical}:${this.endless}`
    const relaid = this.layout !== undefined && this.layout !== layout
    this.layout = layout
    // The ring is rebuilt around the new slides, so there is no scroll to continue from.
    const rebuilt = changed && this.endless
    if (relaid || rebuilt) this.aligned = undefined
    else if (!this.ordered) this.writeOrder()

    if (options.index === undefined) {
      // A server-rendered list may already be scrolled before the first connection.
      this.index ??= this.scrolled === 0 ? options.defaultIndex ?? 0 : this.nearestStop()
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
    if (relaid || (rebuilt && settled) || (this.aligned !== this.position && (this.position !== previous || !this.hidesFocus()))) {
      this.align(changed)
    } else if (rebuilt) {
      this.aligned = Math.max(0, shown ? slides.indexOf(shown) : this.position)
      this.turn(this.aligned, Math.floor(this.room / 2), false)
    }
    this.recenter()
  }

  private part(name: string): HTMLElement | undefined {
    return Array.from(this.root.querySelectorAll<HTMLElement>(`.carousel-${name}`)).find(node => this.owns(node))
  }

  /** Slides can contain another carousel. */
  private owns(node: Element): boolean { return node.closest('.carousel') === this.root }

  private measure({ slidesPerMove, loop, orientation }: CarouselOptions): void {
    const value = Number.parseFloat(getComputedStyle(this.root).getPropertyValue('--carousel-slides-per-view'))
    this.perView = Number.isFinite(value) ? Math.max(1, value) : 1
    this.vertical = orientation === 'vertical'
    // Without a spare slide there is nothing to turn, and loop goes back to the other end.
    this.endless = Boolean(loop) && this.room > 0
    // A longer move would skip slides that nothing else can bring into view.
    // An endless ring also needs the next move on one side and the previous on the other.
    const visible = Math.floor(this.perView)
    const longest = this.endless ? Math.max(1, Math.min(visible, Math.floor(this.room / 2))) : visible
    const perMove = Math.floor(slidesPerMove ?? visible)
    this.stops = carouselStops(this.slides.length, this.perView, perMove >= 1 ? Math.min(longest, perMove) : 1, this.endless)
  }

  /** Slides an endless ring has beyond one view. */
  private get room(): number { return this.slides.length - Math.ceil(this.perView) }

  /** How far a slide sits after the first visible one. */
  private ahead(index: number): number {
    return this.endless ? modulo(index - this.position, this.slides.length) : index - this.position
  }

  /** Last visible slide of a position, counted from 1. */
  private lastVisible(stop: number): number {
    const last = stop + Math.floor(this.perView)
    const count = this.slides.length
    return this.endless ? modulo(last - 1, count) + 1 : Math.min(count, last)
  }

  private name(labels: CarouselLabels, stop: number): string {
    const last = this.lastVisible(stop)
    return (last === stop + 1 && this.authoredName(this.slides[stop])) || labels.position(stop + 1, last, this.slides.length)
  }

  private authoredName(slide: HTMLElement | undefined): string | undefined {
    if (slide?.dataset.label) return slide.dataset.label
    const name = slide?.getAttribute('aria-label')
    return name && name !== this.written.get(slide!) ? name : undefined
  }

  private syncSlides(labels: CarouselLabels): void {
    this.slides.forEach((slide, index) => {
      setAttribute(slide, 'aria-roledescription', labels.slide)
      this.syncOverflow(slide)
      const name = this.authoredName(slide)
      if (slide.dataset.label || !name) {
        const written = name ?? labels.position(index + 1, index + 1, this.slides.length)
        setAttribute(slide, 'aria-label', written)
        this.written.set(slide, written)
      }
    })
    this.syncSnap()
    const { viewport } = this
    setAttribute(this.root, 'aria-roledescription', labels.carousel)
    setAttribute(viewport, 'aria-label', labels.viewport)
    // One page never scrolls, so it must not add an empty tab stop.
    const scrolls = this.stops.length > 1
    if (scrolls || document.activeElement !== viewport) setAttribute(viewport, 'tabindex', scrolls ? '0' : undefined)
    setAttribute(this.root, 'data-static', scrolls ? undefined : '')
    setAttribute(this.root, 'data-mouse-drag', this.options().mouseDrag ? '' : undefined)
    this.announce(labels)
  }

  /** Not every browser lets the keyboard into a scrolling box, which long text in a vertical slide becomes. */
  private syncOverflow(slide: HTMLElement): void {
    const added = this.scrollers.has(slide)
    if (slide.hasAttribute('tabindex') && !added) return
    const needed = this.vertical && slide.scrollHeight > slide.clientHeight + 1 && !slide.querySelector(focusable)
    if (needed === added || (added && slide === document.activeElement)) return
    setAttribute(slide, 'tabindex', needed ? '0' : undefined)
    if (needed) this.scrollers.add(slide)
    else this.scrollers.delete(slide)
  }

  private syncSnap(): void {
    const stops = new Set(this.stops)
    this.slides.forEach((slide, index) => {
      setAttribute(slide, 'data-snap', stops.has(index) && this.reachable(index) ? '' : 'none')
    })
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
    const position = labels.position(this.position + 1, this.lastVisible(this.position), count)
    // Pressing Next several times passes slides that nobody waits to hear about.
    this.live.release = () => { status.textContent = this.live.current }
    this.live.say(first || !slide || this.rotating ? '' : name === position ? position : `${name}, ${position}`)
    this.live.release()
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
    const thumbnails = this.stops.map(stop => this.slides[stop]!.dataset.thumbnail || undefined)
    setAttribute(this.root, 'data-thumbnails', thumbnails.some(Boolean) ? '' : undefined)
    this.stops.forEach((stop, index) => {
      const button = group.children[index]!
      const current = stop === this.position
      setAttribute(button, 'aria-label', this.name(labels, stop))
      setAttribute(button, 'aria-disabled', current ? 'true' : undefined)
      setAttribute(button, 'aria-current', current ? 'true' : undefined)
      this.syncThumbnail(button, thumbnails[index])
    })
  }

  /** The button already has the slide's name, so the image adds none. */
  private syncThumbnail(button: Element, source: string | undefined): void {
    let image = button.querySelector('img')
    if (!source) {
      image?.remove()
      return
    }
    if (!image) {
      image = document.createElement('img')
      image.alt = ''
      image.decoding = 'async'
      image.draggable = false
      image.addEventListener('error', event => { (event.currentTarget as HTMLElement).hidden = true })
      button.append(image)
    }
    if (image.getAttribute('src') === source) return
    image.hidden = false
    image.src = source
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
    if (!document.hidden) this.request(this.neighbor(1, true), 1)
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

  private request(index: number, step?: 1 | -1): void {
    if (index === this.position) return
    const options = this.options()
    this.heading = step && { to: index, step }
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
    if (button === this.part('previous')) this.request(this.neighbor(-1, loop), -1)
    else if (button === this.part('next')) this.request(this.neighbor(1, loop), 1)
    else {
      const at = Array.from(this.part('indicators')?.children ?? []).indexOf(button)
      if (at !== -1) this.request(this.stops[at]!)
    }
  }

  private keydown(event: KeyboardEvent): void {
    // Keys belong to the slide's own controls unless the viewport itself has focus.
    if (event.target !== this.viewport || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const step = !this.vertical ? inlineArrowStep(event.key, this.root)
      : event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : undefined
    const target = step ? this.neighbor(step, this.endless)
      : event.key === 'Home' ? this.stops[0] : event.key === 'End' ? this.stops.at(-1) : undefined
    // At the end of a vertical carousel the arrows go on scrolling the page.
    if (target === undefined || (this.vertical && target === this.position)) return
    event.preventDefault()
    this.request(target, step)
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
    if (at === -1 || (this.ahead(at) >= 0 && this.ahead(at) + 1 <= this.perView)) return
    // Moving under a pressed pointer would lose the click.
    if (!target.matches(':focus-visible')) return
    this.request(carouselStopFor(this.stops, at))
    // The browser also scrolls to the focused control; settle on the slide after it.
    this.alignLater(0)
  }

  private focusOut(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node) || !this.root.contains(event.relatedTarget)) this.hold('focused', false)
  }

  private get rtl(): boolean { return isRtl(this.root) }

  /** Visible length of the viewport along the scrolling axis. */
  private get extent(): number { return this.vertical ? this.viewport.clientHeight : this.viewport.clientWidth }

  /** The furthest the viewport scrolls. */
  private get limit(): number {
    const { viewport } = this
    return Math.max(0, (this.vertical ? viewport.scrollHeight : viewport.scrollWidth) - this.extent)
  }

  /** Scrolled distance from the start edge, positive in both text directions. */
  private get scrolled(): number { return this.vertical ? this.viewport.scrollTop : Math.abs(this.viewport.scrollLeft) }

  /** The stylesheet animates scrolling, and turns that off for reduced motion. */
  private scrollTo(offset: number, instant: boolean): void {
    const { viewport } = this
    if (instant) viewport.style.scrollBehavior = 'auto'
    if (this.vertical) viewport.scrollTop = offset
    // rtl: scroll positions count down from zero there.
    else viewport.scrollLeft = this.rtl ? -offset : offset
    if (instant) viewport.style.scrollBehavior = ''
  }

  /** Distance to a slide from the first shown one. Layout offsets ignore transforms from an animating ancestor. */
  private distance(index: number): number {
    const first = this.slides[this.endless ? this.start ?? 0 : 0]
    const slide = this.slides[index]
    if (!first || !slide) return 0
    // rtl: a slide starts at its right edge there.
    const start = (node: HTMLElement) => this.vertical ? node.offsetTop : node.offsetLeft + (this.rtl ? node.offsetWidth : 0)
    return Math.abs(start(slide) - start(first))
  }

  private offset(index: number): number { return Math.min(this.distance(index), this.limit) }

  /** Where the ring currently shows a slide, counted from its first one. */
  private place(index: number): number { return modulo(index - (this.start ?? 0), this.slides.length) }

  /** Whether the ring has a full view starting at this slide without turning. */
  private reachable(index: number): boolean { return !this.endless || this.place(index) <= this.room }

  /** A renderer that replaces the whole style attribute drops the order. */
  private get ordered(): boolean {
    return !this.endless || this.start === undefined || this.slides.every((slide, index) => slide.style.order === String(this.place(index)))
  }

  private writeOrder(): void {
    this.slides.forEach((slide, index) => { slide.style.order = String(this.place(index)) })
  }

  /** Turn the ring so that a slide sits at a place, keeping what is on screen where it is. */
  private turn(index: number, place: number, keep: boolean): void {
    const start = modulo(index - place, this.slides.length)
    if (keep && start === this.start) return
    const residue = keep ? this.scrolled - this.distance(index) : 0
    this.start = start
    this.writeOrder()
    this.syncSnap()
    this.scrollTo(this.distance(index) + residue, true)
  }

  /** The place that leaves the most slides to scroll to in both directions. */
  private center(): number {
    const { position, room } = this
    // A wheel or swipe has to reach an end here, or it could never leave the carousel and scroll the page.
    if (this.vertical) return Math.min(position, room)
    const before = modulo(position - this.neighbor(-1, true), this.slides.length)
    const after = modulo(this.neighbor(1, true) - position, this.slides.length)
    const spare = room - before - after
    return spare < 0 ? room - after : before + Math.floor(spare / 2)
  }

  /** Make room again on both sides once an endless carousel is at rest. */
  private recenter(): void {
    if (!this.endless || this.drag?.active || this.scrollingTo !== undefined || this.aligned !== this.position) return
    if (Math.abs(this.scrolled - this.distance(this.position)) < 2) this.turn(this.position, this.center(), true)
  }

  /** Turn the ring so that a scroll between two slides crosses no edge. Returns false when that is impossible. */
  private route(from: number, to: number): boolean {
    const count = this.slides.length
    const { room, heading } = this
    const forward = modulo(to - from, count)
    if (forward === 0) return this.reachable(to)
    let step = (heading?.to === to ? heading.step === 1 : forward * 2 <= count) ? forward : forward - count
    if (Math.abs(step) > room) step += step > 0 ? -count : count
    if (Math.abs(step) > room) return false

    // Continue a running scroll from the slide it has reached, when the ring is long enough.
    const ring = this.slides.map((_, place) => modulo((this.start ?? 0) + place, count))
    const { scrolled } = this
    const passed = ring.filter(index => this.distance(index) <= scrolled + 1).at(-1) ?? from
    const coming = ring.find(index => this.distance(index) >= scrolled - 1) ?? from
    const left = (index: number) => step - (this.place(index) - this.place(from))
    let base = left(passed) > 0 ? passed : coming
    let total = left(base)
    const continues = Math.abs(total) <= room
    if (!continues) {
      base = from
      total = step
    } else if (Math.abs(scrolled - this.distance(base)) >= 2) this.pauseSnap()
    this.turn(base, Math.floor((room - Math.abs(total)) / 2) + Math.max(0, -total), continues)
    return true
  }

  private align(instant = false): void {
    clearTimeout(this.alignTimer)
    const from = this.aligned
    this.aligned = this.position
    if (this.drag?.active) this.drag = undefined
    this.root.removeAttribute('data-dragging')
    if (!this.endless && this.start !== undefined) {
      this.start = undefined
      this.slides.forEach(slide => { slide.style.order = '' })
    }
    let jump = instant || from === undefined
    if (this.endless) {
      if (!jump) jump = !this.route(from!, this.position)
      if (jump) {
        this.scrollingTo = undefined
        this.turn(this.position, this.center(), false)
      }
    }
    this.heading = undefined
    if (!this.glide(this.position, jump) || jump) this.resumeSnap()
  }

  /** Returns false when the slide is already in place. */
  private glide(to: number, instant = false): boolean {
    const offset = this.offset(to)
    // A scroll that is still heading elsewhere has to be replaced even if it has not moved yet.
    const pending = this.scrollingTo !== undefined && this.scrollingTo !== to
    if (!pending && Math.abs(this.scrolled - offset) < 2) return false
    this.scrollingTo = to
    this.scrollTo(offset, instant)
    return true
  }

  private coordinate(event: PointerEvent): number {
    return this.vertical ? event.clientY : this.rtl ? -event.clientX : event.clientX
  }

  private press(event: PointerEvent): void {
    this.dragged = false
    const target = event.target as Element
    if (!this.options().mouseDrag || event.pointerType !== 'mouse' || event.button !== 0 || event.defaultPrevented) return
    if (this.stops.length < 2 || !this.owns(target) || target.closest(undraggable)) return
    const pressed = this.coordinate(event)
    this.drag = { pointer: event.pointerId, pressed, from: this.scrolled, active: false }
  }

  private pull(event: PointerEvent): void {
    const { drag, viewport } = this
    if (!drag || drag.pointer !== event.pointerId) return
    // The button was let go where this page could not see it.
    if (event.buttons === 0) {
      this.release(event)
      return
    }
    const moved = drag.pressed - this.coordinate(event)
    if (!drag.active) {
      if (Math.abs(moved) < dragThreshold) return
      drag.active = true
      // A scroll may have moved on since the press.
      drag.from = this.scrolled
      clearTimeout(this.alignTimer)
      clearTimeout(this.settleTimer)
      this.scrollingTo = undefined
      this.stopRotation()
      setAttribute(this.root, 'data-dragging', '')
      viewport.setPointerCapture?.(event.pointerId)
      getSelection()?.removeAllRanges()
    }
    let next = drag.from + moved
    if (this.endless && (next < 0 || next > this.limit)) {
      // Bring the slides from the far end of the ring to the edge being pulled.
      const before = next < 0
      const edge = modulo((this.start ?? 0) + (before ? 0 : this.room), this.slides.length)
      const old = this.distance(edge)
      this.turn(edge, before ? this.room : 0, true)
      const shift = this.distance(edge) - old
      drag.from += shift
      next += shift
    }
    this.scrollTo(next, true)
  }

  private release(event: PointerEvent): void {
    const { drag } = this
    if (!drag || drag.pointer !== event.pointerId) return
    this.drag = undefined
    if (!drag.active) return
    this.dragged = event.type === 'pointerup'
    this.clickTimer = setTimeout(() => { this.dragged = false })
    this.root.removeAttribute('data-dragging')
    this.pauseSnap()
    const moved = drag.pressed - this.coordinate(event)
    let target = this.nearestStop()
    // A short pull still turns the page.
    if (target === this.position && Math.abs(moved) > this.extent / this.perView / 5) {
      const step = moved > 0 ? 1 : -1
      target = this.neighbor(step, this.endless)
      this.heading = { to: target, step }
      if (this.endless) this.route(this.position, target)
      this.heading = undefined
    }
    // Arriving is then handled like the end of a swipe.
    if (!this.glide(target)) this.settle()
  }

  /** Between two slides, snapping would jump to one of them. It returns once a slide has arrived. */
  private pauseSnap(): void { setAttribute(this.root, 'data-gliding', '') }

  private resumeSnap(): void { this.root.removeAttribute('data-gliding') }

  /** Skipped when the position became `settled`, where the browser already snapped. */
  private alignLater(delay: number, settled?: number): void {
    clearTimeout(this.alignTimer)
    this.alignTimer = setTimeout(() => {
      if (this.position === settled) {
        this.recenter()
        return
      }
      if (!this.hidesFocus()) this.align()
    }, delay)
  }

  /** Whether showing the current position would scroll the focused control out of view. */
  private hidesFocus(): boolean {
    const focused = this.slides.findIndex(slide => slide.contains(document.activeElement))
    return focused !== -1 && (this.ahead(focused) < 0 || this.ahead(focused) >= this.perView)
  }

  private nearestStop(): number {
    const { scrolled } = this
    let nearest = this.position
    let distance = this.reachable(nearest) ? Math.abs(this.offset(nearest) - scrolled) : Infinity
    for (const stop of this.stops) {
      if (!this.reachable(stop)) continue
      const candidate = Math.abs(this.offset(stop) - scrolled)
      if (candidate < distance) { nearest = stop; distance = candidate }
    }
    return nearest
  }

  /** Adopt the slide where native scrolling came to rest. */
  private settle(): void {
    clearTimeout(this.settleTimer)
    if (this.extent === 0 || this.drag?.active) return
    const nearest = this.nearestStop()
    // An interrupted animation can end before the scroll that replaced it.
    if (this.scrollingTo !== undefined && this.scrollingTo !== nearest) return
    const { scrolled } = this
    if (Math.abs(scrolled - this.offset(nearest)) >= 2) {
      // A reader who stops the scroll while snapping is off still needs a whole slide.
      if (this.scrollingTo === undefined && this.root.hasAttribute('data-gliding')) this.glide(nearest)
      // An earlier scroll can end just after this one started. Look again unless nothing moves.
      if (this.scrollingTo !== undefined && this.restedAt !== scrolled) {
        this.restedAt = scrolled
        this.settleTimer = setTimeout(() => this.settle(), settleDelay)
        return
      }
    }
    this.restedAt = undefined
    this.scrollingTo = undefined
    this.resumeSnap()
    if (nearest === this.position) {
      this.recenter()
      return
    }
    this.stopRotation()
    this.aligned = nearest
    this.request(nearest)
    // A controlled owner that keeps its index gets the matching slide back.
    this.alignLater(rejectDelay, nearest)
  }
}
