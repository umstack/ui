import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { CarouselController, carouselStopFor, carouselStops, carouselStyle } from '../carousel.js'
import type { CarouselOptions } from '../carousel.js'
import { stubCarouselLayout } from './carousel-layout.js'

let restoreLayout: () => void
const controllers: CarouselController[] = []
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  restoreLayout = stubCarouselLayout()
})
afterEach(() => {
  controllers.splice(0).forEach(controller => controller.disconnect())
  document.body.replaceChildren()
  document.body.removeAttribute('style')
  restoreLayout()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function markup(count: number) {
  const root = document.createElement('section')
  root.className = 'carousel'
  root.innerHTML = `<button class="carousel-rotation" hidden></button><button class="carousel-previous" hidden></button>
    <button class="carousel-next" hidden></button><div class="carousel-viewport"></div>
    <div class="carousel-indicators" hidden></div><div class="carousel-status"></div>`
  const viewport = root.querySelector<HTMLElement>('.carousel-viewport')!
  for (let index = 0; index < count; index++) viewport.append(slide())
  return root
}
function slide() {
  const node = document.createElement('div')
  node.className = 'carousel-slide'
  node.innerHTML = '<a href="#open">Open</a>'
  return node
}
function mount(count: number, options: Partial<CarouselOptions> = {}, root = markup(count)) {
  const change = vi.fn()
  const current: CarouselOptions = { label: 'News', onIndexChange: change, ...options }
  document.body.append(root)
  const controller = new CarouselController(root, () => current)
  controllers.push(controller)
  controller.connect()
  const part = (name: string) => root.querySelector<HTMLElement>(`:scope > .carousel-${name}`)!
  return { root, change, current, controller, part, viewport: part('viewport') }
}
function motion(matches: boolean) {
  let listener = (_event: { matches: boolean }) => {}
  const media = {
    matches,
    addEventListener: (_name: string, next: typeof listener) => { listener = next },
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('matchMedia', () => media)
  return (next: boolean) => { media.matches = next; listener({ matches: next }) }
}

/** Fires every observed size change; the width stays equal to the stubbed viewport. */
function stubResize() {
  let height = 0
  let notify = () => {}
  vi.stubGlobal('ResizeObserver', class {
    constructor(listener: (entries: unknown[]) => void) {
      notify = () => listener([{ borderBoxSize: [{ inlineSize: 100, blockSize: ++height }] }])
    }
    observe() {}
    disconnect() {}
  })
  return () => notify()
}
function rest(viewport: HTMLElement, left: number) {
  viewport.dispatchEvent(new Event('pointerdown'))
  viewport.scrollLeft = left
  viewport.dispatchEvent(new Event('scrollend'))
}

/** Runs smooth scrolls by hand, the way a browser animates, clamps, and snaps them. */
function animate(viewport: HTMLElement) {
  let left = viewport.scrollLeft
  let target = left
  const { dataset } = viewport.parentElement!
  // Mandatory snapping also moves a scroll position set by a script.
  const snap = (value: number) => 'dragging' in dataset || 'gliding' in dataset ? value : Math.round(value / 100) * 100
  const clamp = (value: number) => snap(Math.min(Math.max(0, value), viewport.scrollWidth - viewport.clientWidth))
  Object.defineProperty(viewport, 'scrollLeft', {
    configurable: true,
    get: () => left,
    set(value: number) {
      target = clamp(value)
      if (viewport.style.scrollBehavior === 'auto') left = target
    },
  })
  return {
    /** Slide at the start edge, with a fraction while between two slides. */
    screen() {
      const slides = [...viewport.children] as HTMLElement[]
      return (slides.findIndex(node => node.offsetLeft === Math.floor(left / 100) * 100) + (left % 100) / 100)
    },
    heading: () => Math.sign(target - left),
    advance(share: number) { left += (target - left) * share },
    finish() { left = target; viewport.dispatchEvent(new Event('scrollend')) },
    reach: () => [left / 100, (viewport.scrollWidth - viewport.clientWidth - left) / 100],
  }
}
function mouse(type: string, at: { x?: number; y?: number }, target: EventTarget = window, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, buttons: 1, clientX: at.x ?? 0, clientY: at.y ?? 0, ...init })
  Object.assign(event, { pointerType: 'mouse', pointerId: 1 })
  target.dispatchEvent(event)
}

describe('carousel positions', () => {
  it('lists every reachable position, including a clamped last view', () => {
    expect(carouselStops(0, 1, 1)).toEqual([])
    expect(carouselStops(1, 1, 1)).toEqual([0])
    expect(carouselStops(2, 3, 3)).toEqual([0])
    expect(carouselStops(10, 3, 3)).toEqual([0, 3, 6, 7])
    expect(carouselStops(3, 1.5, 1)).toEqual([0, 1, 2])
    expect(carouselStops(5, 2, 2, true)).toEqual([0, 2, 4])
    expect(carouselStops(6, 2, 2, true)).toEqual([0, 2, 4])
  })

  it('maps any slide to the position that shows it', () => {
    const stops = [0, 3, 6, 7]
    expect([-4, 2, 5, 6, 9].map(index => carouselStopFor(stops, index))).toEqual([0, 0, 3, 6, 7])
    expect(carouselStopFor([], 4)).toBe(0)
  })

  it('leaves the slide count to CSS unless the prop is a usable number', () => {
    expect(carouselStyle({})['--carousel-slides-per-view']).toBeUndefined()
    expect(carouselStyle({ slidesPerView: NaN })['--carousel-slides-per-view']).toBeUndefined()
    expect(carouselStyle({ slidesPerView: 0 })['--carousel-slides-per-view']).toBe('1')
    expect(carouselStyle({ slidesPerView: 2.5 })['--carousel-slides-per-view']).toBe('2.5')
  })
})

describe('CarouselController scrolling', () => {
  it('mirrors offsets and arrow keys in right-to-left text', () => {
    document.body.style.direction = 'rtl'
    const { viewport, change } = mount(3)
    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(viewport.scrollLeft).toBe(-100)
  })

  it('waits for scrolling to pause in browsers without scrollend', () => {
    const supported = Object.getOwnPropertyDescriptor(window, 'onscrollend')
    if (supported) {
      Reflect.deleteProperty(window, 'onscrollend')
      onTestFinished(() => { Object.defineProperty(window, 'onscrollend', supported) })
    }
    const { viewport, change } = mount(4)
    viewport.dispatchEvent(new Event('touchmove'))
    viewport.scrollLeft = 100
    viewport.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(100)
    viewport.scrollLeft = 300
    viewport.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(149)
    expect(change).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(change).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('ignores an interrupted animation but accepts the reader taking over', () => {
    const { part, viewport, change } = mount(5)
    part('next').click()
    part('next').click()
    // The first animation reports its end while the second is still on the way.
    viewport.scrollLeft = 100
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change.mock.calls).toEqual([[1], [2]])
    viewport.dispatchEvent(new Event('wheel'))
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change).toHaveBeenLastCalledWith(1)
  })

  it('does not scroll focus out of view when an owner rejects a swipe', () => {
    const { controller, root, viewport, change } = mount(3, { index: 0 })
    root.querySelectorAll('a')[2]!.focus()
    rest(viewport, 200)
    vi.advanceTimersByTime(1000)
    expect(change).toHaveBeenLastCalledWith(2)
    expect(viewport.scrollLeft).toBe(200)
    // Any later render must keep the same promise.
    controller.sync()
    expect(viewport.scrollLeft).toBe(200)
  })

  it('recomputes positions when CSS changes the slide count', () => {
    const resize = stubResize()
    const { root, part, viewport } = mount(6)
    part('next').click()
    part('next').click()
    root.style.setProperty('--carousel-slides-per-view', '3')
    resize()
    expect(part('indicators').children).toHaveLength(2)
    expect(viewport.scrollLeft).toBe(0)
  })

  it('recomputes positions when only a media query changes the slide count', () => {
    const { root, part } = mount(6)
    root.style.setProperty('--carousel-slides-per-view', '3')
    window.dispatchEvent(new Event('resize'))
    expect(part('indicators').children).toHaveLength(2)
  })

  it('leaves a swipe alone when content changes the height', () => {
    const resize = stubResize()
    const { viewport, change } = mount(3)
    viewport.dispatchEvent(new Event('pointerdown'))
    viewport.scrollLeft = 90
    resize()
    expect(viewport.scrollLeft).toBe(90)
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('leaves a swipe alone when more slides load at the end', () => {
    const { controller, viewport } = mount(3)
    viewport.dispatchEvent(new Event('pointerdown'))
    viewport.scrollLeft = 90
    viewport.append(slide())
    controller.sync()
    expect(viewport.scrollLeft).toBe(90)
  })

  it('cancels a running scroll when the owner reverses before it moves', () => {
    const { controller, current, viewport, change } = mount(3, { index: 0 })
    let left = 0
    const assigned = vi.fn()
    // A smooth scroll that has not moved yet.
    Object.defineProperty(viewport, 'scrollLeft', { configurable: true, get: () => left, set: assigned })
    current.index = 1
    controller.sync()
    current.index = 0
    controller.sync()
    expect(assigned.mock.calls).toEqual([[100], [0]])
    left = 100
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change).not.toHaveBeenCalled()
  })

  it('reaches the default slide when slides arrive in batches', () => {
    const { controller, part, viewport } = mount(1, { defaultIndex: 2 })
    for (let count = 0; count < 3; count++) {
      viewport.append(slide())
      controller.sync()
    }
    expect(part('indicators').children[2]!.getAttribute('aria-current')).toBe('true')
    expect(viewport.scrollLeft).toBe(200)
  })

  it('keeps the slide a reader scrolled to before the controller connected', () => {
    const root = markup(4)
    root.querySelector('.carousel-viewport')!.scrollLeft = 200
    const { part, viewport } = mount(4, {}, root)
    expect(viewport.scrollLeft).toBe(200)
    expect(part('indicators').children[2]!.getAttribute('aria-current')).toBe('true')
  })

  it('respects a name authored directly on a slide', () => {
    const root = markup(2)
    root.querySelector('.carousel-slide')!.setAttribute('aria-label', 'Open day')
    const { controller, viewport, part } = mount(2, {}, root)
    viewport.append(slide())
    controller.sync()
    expect([...viewport.children].map(node => node.getAttribute('aria-label'))).toEqual(['Open day', '2 of 3', '3 of 3'])
    expect(part('indicators').firstElementChild!.getAttribute('aria-label')).toBe('Open day')
  })

  it('never skips slides when asked to move further than one view', () => {
    const { part } = mount(4, { slidesPerMove: 3 })
    expect(part('indicators').children).toHaveLength(4)
  })

  it('leaves a nested carousel to its own controller', () => {
    const outer = markup(2)
    const inner = markup(3)
    outer.querySelector('.carousel-slide')!.append(inner)
    const outside = mount(2, {}, outer)
    const controller = new CarouselController(inner, () => ({ label: 'Photos' }))
    controllers.push(controller)
    controller.connect()
    inner.querySelector<HTMLElement>('.carousel-next')!.click()
    expect(outside.change).not.toHaveBeenCalled()
    expect(outside.part('indicators').children).toHaveLength(2)
    expect(inner.querySelectorAll('.carousel-indicator')[1]!.getAttribute('aria-current')).toBe('true')
  })

  it('keeps its position and pause state across a reconnect', () => {
    const { controller, part, viewport, change } = mount(3, { autoplay: true })
    part('next').click()
    controller.disconnect()
    viewport.scrollLeft = 0
    controller.connect()
    expect(viewport.scrollLeft).toBe(100)
    expect(part('rotation').getAttribute('aria-label')).toBe('Start slide rotation')
    part('next').click()
    expect(change.mock.calls).toEqual([[1], [2]])
  })
})

describe('CarouselController rotation', () => {
  const options = { autoplay: true, autoplayInterval: 1000 }

  it('pauses under the pointer and resumes with a full interval', () => {
    const { root, change } = mount(3, options)
    vi.advanceTimersByTime(900)
    root.dispatchEvent(new Event('pointerenter'))
    vi.advanceTimersByTime(5000)
    expect(change).not.toHaveBeenCalled()
    root.dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(999)
    expect(change).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('stays stopped after focus enters until the reader starts it again', () => {
    const { root, part, change } = mount(3, options)
    const link = root.querySelector('a')!
    link.focus()
    link.blur()
    vi.advanceTimersByTime(5000)
    expect(change).not.toHaveBeenCalled()
    expect(part('rotation').getAttribute('aria-label')).toBe('Start slide rotation')
    part('rotation').focus()
    part('rotation').click()
    vi.advanceTimersByTime(1000)
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('announces the first and the last slide of several quick presses', () => {
    const { part } = mount(5)
    part('next').click()
    part('next').click()
    part('next').click()
    expect(part('status').textContent).toBe('2 of 5')
    vi.advanceTimersByTime(1000)
    expect(part('status').textContent).toBe('4 of 5')
  })

  it('stops for a button press that moves no focus, as in Safari', () => {
    const { part, change } = mount(3, options)
    part('next').click()
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(part('rotation').getAttribute('aria-label')).toBe('Start slide rotation')
    expect(part('status').textContent).toBe('2 of 3')
    vi.advanceTimersByTime(5000)
    expect(change).toHaveBeenCalledOnce()
  })

  it('pauses while the stop button has focus, so one press stops it', () => {
    const { part, change } = mount(3, options)
    part('rotation').focus()
    vi.advanceTimersByTime(5000)
    expect(change).not.toHaveBeenCalled()
    part('rotation').click()
    part('rotation').blur()
    vi.advanceTimersByTime(5000)
    expect(change).not.toHaveBeenCalled()
  })

  it('does not start under reduced motion and stops when it is turned on', () => {
    const setReduced = motion(true)
    const reduced = mount(3, options)
    vi.advanceTimersByTime(5000)
    expect(reduced.change).not.toHaveBeenCalled()
    expect(reduced.part('rotation').getAttribute('aria-label')).toBe('Start slide rotation')
    setReduced(false)
    const moving = mount(3, options)
    vi.advanceTimersByTime(1000)
    expect(moving.change).toHaveBeenCalledOnce()
    setReduced(true)
    vi.advanceTimersByTime(5000)
    expect(moving.change).toHaveBeenCalledOnce()
  })

  it('never moves without a button that can stop it', () => {
    const root = markup(3)
    root.querySelector('.carousel-rotation')!.remove()
    const { change } = mount(3, options, root)
    vi.advanceTimersByTime(20_000)
    expect(change).not.toHaveBeenCalled()
  })

  it('keeps asking a controlled owner and waits in a background tab', () => {
    const { change } = mount(3, { ...options, index: 0 })
    vi.advanceTimersByTime(2000)
    expect(change.mock.calls).toEqual([[1], [1]])
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    vi.advanceTimersByTime(5000)
    expect(change).toHaveBeenCalledTimes(2)
  })
})

describe('CarouselController endless loop', () => {
  it.each([
    [2, 1, 1], [3, 1, 1], [3, 2, 2], [4, 3, 3], [5, 1, 1], [5, 2, 2], [6, 4, 4], [7, 2, 1], [5, 1.5, 1],
  ])('keeps going the same way round with %i slides, %f per view, %i per move', (count, perView, slidesPerMove) => {
    const root = markup(count)
    root.style.setProperty('--carousel-slides-per-view', String(perView))
    const { viewport, part, change } = mount(count, { loop: true, slidesPerMove }, root)
    const motion = animate(viewport)
    const order = [...viewport.children]
    for (const [name, step] of [['next', 1], ['previous', -1]] as const) {
      const pages = part('indicators').children.length
      for (let move = 0; move <= pages; move++) {
        const before = motion.screen()
        part(name).click()
        // The ring turned unseen: the same slide is on screen, and the target lies ahead.
        expect(motion.screen()).toBe(before)
        expect(motion.heading()).toBe(step)
        motion.finish()
        expect(motion.screen()).toBe(change.mock.lastCall![0])
      }
    }
    expect([...viewport.children]).toEqual(order)
  })

  it('leaves slides to swipe to on both sides of every resting slide', () => {
    const { viewport, part, change } = mount(3, { loop: true })
    const motion = animate(viewport)
    expect(part('previous').hasAttribute('aria-disabled')).toBe(false)
    for (const expected of [2, 1, 0]) {
      expect(motion.reach()).toEqual([1, 1])
      rest(viewport, 0)
      motion.finish()
      expect(change).toHaveBeenLastCalledWith(expected)
    }
    expect(motion.reach()).toEqual([1, 1])
  })

  it('continues from what is on screen when pressed again mid-scroll', () => {
    const { viewport, part } = mount(5, { loop: true })
    const motion = animate(viewport)
    part('next').click()
    motion.advance(0.5)
    expect(motion.screen()).toBe(0.5)
    part('next').click()
    expect(motion.screen()).toBe(0.5)
    part('next').click()
    expect(motion.screen()).toBe(0.5)
    expect(motion.heading()).toBe(1)
    part('previous').click()
    expect(motion.screen()).toBe(0.5)
    motion.finish()
    expect(motion.screen()).toBe(2)
  })

  it('takes the short way round to an indicator', () => {
    const { viewport, part } = mount(5, { loop: true })
    const motion = animate(viewport)
    part('indicators').querySelectorAll('button')[4]!.click()
    expect(motion.heading()).toBe(-1)
    motion.finish()
    expect(motion.screen()).toBe(4)
  })

  it('returns a rejected swipe across the seam', () => {
    const { viewport, change } = mount(3, { loop: true, index: 0 })
    const motion = animate(viewport)
    rest(viewport, 0)
    motion.finish()
    expect(change).toHaveBeenCalledExactlyOnceWith(2)
    vi.advanceTimersByTime(250)
    expect(motion.heading()).toBe(1)
    motion.finish()
    expect(motion.screen()).toBe(0)
    expect(change).toHaveBeenCalledOnce()
  })

  it('names a view that wraps past the last slide', () => {
    const { part } = mount(3, { loop: true, slidesPerView: 2 }, (() => {
      const root = markup(3)
      root.style.setProperty('--carousel-slides-per-view', '2')
      return root
    })())
    expect([...part('indicators').children].map(node => node.getAttribute('aria-label'))).toEqual(['1 to 2 of 3', '2 to 3 of 3', '3 to 1 of 3'])
  })

  it('keeps focus on the slide it scrolls to and follows added and removed slides', () => {
    const { controller, viewport, root } = mount(4, { loop: true })
    const motion = animate(viewport)
    const link = root.querySelectorAll('a')[3]!
    link.focus()
    motion.finish()
    expect(document.activeElement).toBe(link)
    expect(motion.screen()).toBe(3)
    viewport.prepend(slide())
    controller.sync()
    expect(motion.screen()).toBe(4)
    viewport.firstElementChild!.remove()
    viewport.lastElementChild!.remove()
    controller.sync()
    expect(motion.screen()).toBe(2)
  })

  it('keeps room to swipe back when several slides are visible', () => {
    const root = markup(4)
    root.style.setProperty('--carousel-slides-per-view', '2')
    const { viewport, part } = mount(4, { loop: true }, root)
    const motion = animate(viewport)
    expect(part('indicators').children).toHaveLength(4)
    expect(motion.reach()).toEqual([1, 1])
  })

  it('restores the ring when a renderer replaces the style of a slide', async () => {
    const { viewport } = mount(3, { loop: true })
    const orders = () => [...viewport.children].map(node => (node as HTMLElement).style.order)
    const before = orders()
    viewport.children[0]!.setAttribute('style', 'color: red')
    await Promise.resolve()
    expect(orders()).toEqual(before)
  })

  it('keeps the visible slide when one is added while focus is in another', () => {
    const { controller, viewport, root } = mount(3, { loop: true })
    const motion = animate(viewport)
    root.querySelector('a')!.focus()
    rest(viewport, 200)
    motion.finish()
    expect(motion.screen()).toBe(1)
    viewport.append(slide())
    controller.sync()
    expect(motion.screen()).toBe(1)
    expect(new Set([...viewport.children].map(node => (node as HTMLElement).style.order)).size).toBe(4)
  })

  it('goes back to document order when looping is turned off', () => {
    const { controller, current, viewport, part } = mount(3, { loop: true })
    part('previous').click()
    expect(viewport.querySelector<HTMLElement>('.carousel-slide')!.style.order).not.toBe('')
    current.loop = false
    controller.sync()
    expect([...viewport.children].map(node => (node as HTMLElement).style.order)).toEqual(['', '', ''])
    expect(viewport.scrollLeft).toBe(200)
  })
})

describe('CarouselController vertical', () => {
  const vertical = (count: number, options: Partial<CarouselOptions> = {}) => {
    const root = markup(count)
    root.dataset.orientation = 'vertical'
    return mount(count, { orientation: 'vertical', ...options }, root)
  }

  it('scrolls down, and leaves the arrow keys to the page at its ends', () => {
    const { viewport, change } = vertical(2)
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      viewport.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect([press('ArrowUp'), press('ArrowRight'), press('ArrowDown'), press('ArrowDown')]).toEqual([false, false, true, false])
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(viewport.scrollTop).toBe(100)
    expect(viewport.scrollLeft).toBe(0)
  })

  it('lets the keyboard into a slide whose text has to scroll', () => {
    const root = markup(2)
    root.dataset.orientation = 'vertical'
    const [text, linked] = [...root.querySelectorAll<HTMLElement>('.carousel-slide')]
    text!.textContent = 'Long text'
    for (const node of [text!, linked!]) Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 500 })
    const { controller } = mount(2, { orientation: 'vertical' }, root)
    expect([text!.getAttribute('tabindex'), linked!.getAttribute('tabindex')]).toEqual(['0', null])
    Object.defineProperty(text!, 'scrollHeight', { configurable: true, value: 0 })
    controller.sync()
    expect(text!.hasAttribute('tabindex')).toBe(false)
  })

  it('gives an endless ring ends to scroll past, so the page behind stays reachable', () => {
    const { viewport, part } = vertical(3, { loop: true })
    part('previous').click()
    viewport.dispatchEvent(new Event('scrollend'))
    expect(viewport.scrollTop).toBe(200)
    part('next').click()
    viewport.dispatchEvent(new Event('scrollend'))
    expect(viewport.scrollTop).toBe(0)
  })
})

describe('CarouselController mouse dragging', () => {
  const drag = (viewport: HTMLElement, from: number, to: number, target: EventTarget = viewport) => {
    mouse('pointerdown', { x: from }, target)
    mouse('pointermove', { x: to })
    mouse('pointerup', { x: to }, window, { buttons: 0 })
  }

  it('is off unless asked for, and leaves touch to the browser', () => {
    const off = mount(3)
    drag(off.viewport, 90, 10)
    expect(off.viewport.scrollLeft).toBe(0)
    const on = mount(3, { mouseDrag: true })
    const touch = new MouseEvent('pointerdown', { bubbles: true, buttons: 1, clientX: 90 })
    Object.assign(touch, { pointerType: 'touch', pointerId: 1 })
    on.viewport.dispatchEvent(touch)
    mouse('pointermove', { x: 10 })
    expect(on.viewport.scrollLeft).toBe(0)
  })

  it('follows the pointer, then settles on the next slide and swallows the click', () => {
    const { root, viewport, change } = mount(3, { mouseDrag: true, autoplay: true })
    const motion = animate(viewport)
    const link = root.querySelector('a')!
    const clicked = vi.fn((event: Event) => event.preventDefault())
    link.addEventListener('click', clicked)
    mouse('pointerdown', { x: 90 }, link)
    mouse('pointermove', { x: 87 })
    expect(root.hasAttribute('data-dragging')).toBe(false)
    mouse('pointermove', { x: 60 })
    expect(viewport.scrollLeft).toBe(30)
    expect(root.hasAttribute('data-dragging')).toBe(true)
    expect(root.querySelector('.carousel-rotation')!.getAttribute('aria-label')).toBe('Start slide rotation')
    // Scrolling by hand ends many small scrolls; none of them is a choice yet.
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change).not.toHaveBeenCalled()
    mouse('pointerup', { x: 60 }, window, { buttons: 0 })
    link.click()
    expect(clicked).not.toHaveBeenCalled()
    // The last instant scroll reports its end while the slide is still on its way.
    motion.advance(0.3)
    viewport.dispatchEvent(new Event('scrollend'))
    expect(change).not.toHaveBeenCalled()
    expect(root.hasAttribute('data-gliding')).toBe(true)
    motion.finish()
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(viewport.scrollLeft).toBe(100)
    expect(root.matches('[data-dragging], [data-gliding]')).toBe(false)
    vi.advanceTimersByTime(1)
    link.click()
    expect(clicked).toHaveBeenCalledOnce()
  })

  it('returns after a nudge, and when a controlled owner keeps its slide', () => {
    const { viewport, change } = mount(3, { mouseDrag: true, index: 1 })
    const motion = animate(viewport)
    drag(viewport, 50, 40)
    motion.finish()
    expect(change).not.toHaveBeenCalled()
    expect(viewport.scrollLeft).toBe(100)
    drag(viewport, 10, 90)
    motion.finish()
    expect(change).toHaveBeenCalledExactlyOnceWith(0)
    vi.advanceTimersByTime(250)
    motion.finish()
    expect(viewport.scrollLeft).toBe(100)
  })

  it('leaves form fields and plain clicks alone', () => {
    const { root, viewport, change } = mount(3, { mouseDrag: true })
    const input = document.createElement('input')
    viewport.firstElementChild!.append(input)
    drag(viewport, 90, 10, input)
    expect(viewport.scrollLeft).toBe(0)
    drag(viewport, 50, 48, root.querySelector('a')!)
    expect(root.hasAttribute('data-dragging')).toBe(false)
    expect(change).not.toHaveBeenCalled()
  })

  it('ends when the button was released outside the page', () => {
    const { root, viewport } = mount(3, { mouseDrag: true })
    const motion = animate(viewport)
    mouse('pointerdown', { x: 90 }, viewport)
    mouse('pointermove', { x: 20 })
    mouse('pointermove', { x: 0 }, window, { buttons: 0 })
    motion.finish()
    expect(root.hasAttribute('data-dragging')).toBe(false)
    expect(viewport.scrollLeft).toBe(100)
  })

  it.each([[2, 'left'], [2, 'right'], [3, 'left'], [5, 'right']] as const)('drags through several laps of %i endless slides to the %s', (count, way) => {
    const { viewport, change } = mount(count, { mouseDrag: true, loop: true })
    const motion = animate(viewport)
    const step = way === 'left' ? 1 : -1
    mouse('pointerdown', { x: 0 }, viewport)
    for (let moved = 10; moved <= 1310; moved += 10) {
      mouse('pointermove', { x: -step * moved })
      expect(motion.screen()).toBeCloseTo((((step * moved / 100) % count) + count) % count)
    }
    mouse('pointerup', { x: -step * 1310 }, window, { buttons: 0 })
    motion.finish()
    const expected = ((step * 13) % count + count) % count
    expect(motion.screen()).toBe(expected)
    expect(change).toHaveBeenCalledExactlyOnceWith(expected)
  })

  it('mirrors in right-to-left text', () => {
    document.body.style.direction = 'rtl'
    const { viewport } = mount(3, { mouseDrag: true })
    mouse('pointerdown', { x: 10 }, viewport)
    mouse('pointermove', { x: 70 })
    expect(viewport.scrollLeft).toBe(-60)
  })
})

it('does not settle while a finger holds the slides still, without scrollend', () => {
  const supported = Object.getOwnPropertyDescriptor(window, 'onscrollend')
  if (supported) {
    Reflect.deleteProperty(window, 'onscrollend')
    onTestFinished(() => { Object.defineProperty(window, 'onscrollend', supported) })
  }
  const { viewport, change } = mount(4, { loop: true })
  const touch = (name: string, touches: number) => viewport.dispatchEvent(Object.assign(new Event(name), { touches: { length: touches } }))
  touch('touchstart', 1)
  viewport.scrollLeft = 0
  viewport.dispatchEvent(new Event('scroll'))
  vi.advanceTimersByTime(1000)
  expect(change).not.toHaveBeenCalled()
  touch('touchend', 0)
  vi.advanceTimersByTime(150)
  expect(change).toHaveBeenCalledExactlyOnceWith(3)
})

it('falls back to the dot when a thumbnail cannot load, and tries a new address', () => {
  const root = markup(2)
  const first = root.querySelector<HTMLElement>('.carousel-slide')!
  first.dataset.thumbnail = '/missing.jpg'
  const { controller, part } = mount(2, {}, root)
  const image = part('indicators').querySelector('img')!
  image.dispatchEvent(new Event('error'))
  controller.sync()
  expect(image.hidden).toBe(true)
  first.dataset.thumbnail = '/found.jpg'
  controller.sync()
  expect(image.hidden).toBe(false)
})
