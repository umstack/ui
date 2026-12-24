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

describe('carousel positions', () => {
  it('lists every reachable position, including a clamped last view', () => {
    expect(carouselStops(0, 1, 1)).toEqual([])
    expect(carouselStops(1, 1, 1)).toEqual([0])
    expect(carouselStops(2, 3, 3)).toEqual([0])
    expect(carouselStops(10, 3, 3)).toEqual([0, 3, 6, 7])
    expect(carouselStops(3, 1.5, 1)).toEqual([0, 1, 2])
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
