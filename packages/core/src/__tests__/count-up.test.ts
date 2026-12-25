import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CountUpController,
  easeCountUp,
  formatCountUpValue,
  interpolateCountUp,
  type CountUpOptions,
} from '../count-up.js'

function stubReducedMotion(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  const mql = {
    get matches() { return matches },
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  } as unknown as MediaQueryList
  vi.spyOn(window, 'matchMedia').mockReturnValue(mql)
  return {
    setMatches(next: boolean) {
      matches = next
      for (const fn of listeners) fn()
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CountUp pure helpers', () => {
  it('clamps easing, interpolates smoothly, and formats locales/prefixes/invalid values', () => {
    expect(easeCountUp(-1)).toBe(0)
    expect(easeCountUp(0)).toBe(0)
    expect(easeCountUp(0.5, 'linear')).toBe(0.5)
    expect(easeCountUp(0.5, 'easeOut')).toBeGreaterThan(0.5)
    expect(easeCountUp(2)).toBe(1)

    expect(interpolateCountUp(10, 110, 0.5, 'linear')).toBe(60)
    expect(formatCountUpValue(1250.5, { locale: 'en-US', decimals: 1, prefix: '$', suffix: ' USD' })).toBe('$1,250.5 USD')
    expect(formatCountUpValue(Number.NaN, { invalidLabel: 'N/A' })).toBe('N/A')
  })
})

describe('CountUpController', () => {
  it('stays completely still when prefers-reduced-motion: reduce is active', () => {
    stubReducedMotion(true)
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame')
    const frames: Array<{ text: string; animating: boolean }> = []
    const onComplete = vi.fn()

    const controller = new CountUpController({
      getOptions: () => ({ value: 1200, from: 0, duration: 800, locale: 'en-US', onComplete }),
      onFrame: (text, animating) => frames.push({ text, animating }),
    })

    controller.connect()
    expect(raf).not.toHaveBeenCalled()
    expect(frames).toEqual([{ text: '1,200', animating: false }])
    expect(onComplete).toHaveBeenCalledWith(1200)
    controller.disconnect()
  })

  it('animates via requestAnimationFrame when motion is allowed and snaps if reduced motion turns on', () => {
    const motion = stubReducedMotion(false)
    let currentTime = 100
    vi.spyOn(performance, 'now').mockImplementation(() => currentTime)
    const queue = new Map<number, FrameRequestCallback>()
    let nextId = 0
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(cb => {
      const id = ++nextId
      queue.set(id, cb)
      return id
    })
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(id => {
      queue.delete(id)
    })

    const frames: Array<{ text: string; animating: boolean }> = []
    const onComplete = vi.fn()

    const controller = new CountUpController({
      getOptions: () => ({ value: 100, from: 0, duration: 400, easing: 'linear', decimals: 0, onComplete }),
      onFrame: (text, animating) => frames.push({ text, animating }),
    })

    controller.connect()
    expect(frames.at(-1)).toEqual({ text: '0', animating: true })

    currentTime = 300 // halfway through 400ms
    const [firstId, firstCb] = [...queue.entries()][0]!
    queue.delete(firstId)
    firstCb(currentTime)
    expect(frames.at(-1)).toEqual({ text: '50', animating: true })

    // Turn reduced motion on mid-flight -> cancels RAF and jumps to final value immediately.
    motion.setMatches(true)
    expect(queue.size).toBe(0)
    expect(frames.at(-1)).toEqual({ text: '100', animating: false })
    expect(onComplete).toHaveBeenCalledWith(100)

    controller.disconnect()
  })

  it('continues after a reconnection and shows no stray fraction digits', () => {
    stubReducedMotion(false)
    vi.spyOn(performance, 'now').mockReturnValue(0)
    let frame: FrameRequestCallback | undefined
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => { frame = callback; return 1 })
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => { frame = undefined })
    const options: CountUpOptions = { value: 1000, duration: 900, easing: 'linear' }
    let shown: unknown[] = []
    const controller = new CountUpController({ getOptions: () => options, onFrame: (...values) => { shown = values } })
    // React Strict Mode connects, disconnects, and connects again.
    controller.connect()
    controller.disconnect()
    controller.connect()
    frame!(100)
    expect(shown).toEqual(['111', true, '1,000'])

    // A new value starts from the number on the screen.
    options.value = 500
    controller.sync()
    expect(shown).toEqual(['111', true, '500'])
    options.value = 12.5
    controller.sync()
    expect(shown[0]).toBe('111.1')
    controller.disconnect()
  })

  it('accepts any number of decimals', () => {
    expect(formatCountUpValue(1.5, { decimals: -1 })).toBe('2')
    expect(formatCountUpValue(1.5, { decimals: 500 })).toMatch(/^1\.50{19}$/)
    expect(formatCountUpValue(1.5, { decimals: Number.NaN })).toBe('1.5')
  })

  it('waits for intersection when startOnVisible is enabled and disconnects observer on cleanup', () => {
    stubReducedMotion(false)
    let ioCallback: IntersectionObserverCallback | undefined
    const disconnectSpy = vi.fn()
    const observeSpy = vi.fn()
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) { ioCallback = cb }
      observe = observeSpy
      disconnect = disconnectSpy
      unobserve = vi.fn()
      takeRecords = () => []
      root = null
      rootMargin = ''
      thresholds = []
    }
    vi.stubGlobal('IntersectionObserver', FakeIO)

    const el = document.createElement('span')
    const frames: string[] = []
    const controller = new CountUpController({
      getOptions: () => ({ value: 500, from: 0, duration: 0, startOnVisible: true }),
      getElement: () => el,
      onFrame: text => frames.push(text),
    })

    // duration: 0 skips motion immediately; test with positive duration and RAF stub:
    controller.disconnect()
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1)
    const c2 = new CountUpController({
      getOptions: () => ({ value: 500, from: 0, duration: 500, startOnVisible: true, locale: 'en-US' }),
      getElement: () => el,
      onFrame: text => frames.push(text),
    })
    c2.connect()
    expect(observeSpy).toHaveBeenCalledWith(el)
    expect(raf).not.toHaveBeenCalled()
    expect(frames.at(-1)).toBe('0')

    ioCallback!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(disconnectSpy).toHaveBeenCalled()
    expect(raf).toHaveBeenCalled()
    c2.disconnect()
    vi.unstubAllGlobals()
  })
})
