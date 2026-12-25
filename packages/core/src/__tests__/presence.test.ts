import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PresenceController } from '../presence.js'

function mockMatchMedia(reduced: boolean) {
  let current = reduced
  const listeners = new Set<() => void>()
  const mql = {
    get matches() { return current },
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, listener: () => void) => { listeners.add(listener) },
    removeEventListener: (_: string, listener: () => void) => { listeners.delete(listener) },
  }
  vi.stubGlobal('matchMedia', vi.fn(() => mql))
  return {
    set(next: boolean) {
      current = next
      for (const listener of [...listeners]) listener()
    },
  }
}

/** The part of a Web Animation that the controller reads. jsdom has none, so the end of real CSS motion needs a browser. */
function fakeAnimation(endTime: number) {
  let settle!: { resolve: (animation: Animation) => void; reject: (reason: unknown) => void }
  const animation = {
    playState: 'running',
    playbackRate: 1,
    currentTime: 0,
    effect: { getComputedTiming: () => ({ endTime }) },
    finished: new Promise<Animation>((resolve, reject) => { settle = { resolve, reject } }),
    finish() {
      this.playState = 'finished'
      settle.resolve(this as unknown as Animation)
    },
    cancel() {
      this.playState = 'idle'
      settle.reject(new DOMException('cancelled', 'AbortError'))
    },
  }
  animation.finished.catch(() => {})
  return animation
}

function animated() {
  const element = document.createElement('div')
  const animations: ReturnType<typeof fakeAnimation>[] = []
  element.getAnimations = () => animations as unknown as Animation[]
  document.body.append(element)
  return { element, animations }
}

const flush = () => vi.advanceTimersByTimeAsync(0)
const twoFrames = () => vi.advanceTimersByTimeAsync(34)

describe('PresenceController', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
  })

  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('starts closed when initially closed and open when initially open', () => {
    const closed = new PresenceController({ open: false })
    expect(closed.snapshot).toEqual({ present: false, state: 'closed' })
    closed.dispose()

    const opened = new PresenceController({ open: true })
    expect(opened.snapshot).toEqual({ present: true, state: 'open' })
    opened.dispose()
  })

  it('stays mounted until the longest of its own closing animations ends', async () => {
    mockMatchMedia(false)
    const { element, animations } = animated()
    const onExitComplete = vi.fn()
    const controller = new PresenceController({ open: true, onExitComplete })
    controller.setElement(element)

    controller.setOpen(false)
    const [fade, slide] = [fakeAnimation(100), fakeAnimation(300)]
    animations.push(fade, slide)
    await twoFrames()

    fade.finish()
    element.dispatchEvent(new Event('transitionend', { bubbles: true }))
    await flush()
    expect(controller.snapshot).toEqual({ present: true, state: 'closing' })

    slide.finish()
    await flush()
    expect(controller.snapshot).toEqual({ present: false, state: 'closed' })
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    controller.dispose()
  })

  it('plays the closing animation when the element closes in the middle of opening', async () => {
    mockMatchMedia(false)
    const { element, animations } = animated()
    const opening = fakeAnimation(200)
    animations.push(opening)
    const controller = new PresenceController({ open: true })
    controller.setElement(element)

    controller.setOpen(false)
    await twoFrames()
    // The browser cancels the opening animation when the closing styles replace it.
    const closing = fakeAnimation(150)
    animations.push(closing)
    opening.cancel()
    element.dispatchEvent(new Event('animationcancel', { bubbles: true }))
    await flush()
    expect(controller.snapshot.state).toBe('closing')

    closing.finish()
    await flush()
    expect(controller.snapshot.state).toBe('closed')
    controller.dispose()
  })

  it('waits for an owner that renders the closing state in a later task', async () => {
    mockMatchMedia(false)
    const { element, animations } = animated()
    const closing = fakeAnimation(150)
    const controller = new PresenceController({
      open: true,
      onChange: ({ state }) => {
        if (state === 'closing') setTimeout(() => animations.push(closing), 5)
      },
    })
    controller.setElement(element)
    controller.setOpen(false)
    await twoFrames()
    expect(controller.snapshot.state).toBe('closing')
    closing.finish()
    await flush()
    expect(controller.snapshot.state).toBe('closed')
    controller.dispose()
  })

  it('does not wait for an endless animation', async () => {
    mockMatchMedia(false)
    const { element, animations } = animated()
    animations.push(fakeAnimation(Infinity))
    const controller = new PresenceController({ open: true })
    controller.setElement(element)
    controller.setOpen(false)
    await twoFrames()
    expect(controller.snapshot.state).toBe('closed')
    controller.dispose()
  })

  it('closes on a deadline when an animation never ends, and leaves no timer behind', async () => {
    mockMatchMedia(false)
    const { element, animations } = animated()
    animations.push(fakeAnimation(120))
    const controller = new PresenceController({ open: true })
    controller.setElement(element)
    controller.setOpen(false)
    await twoFrames()
    await vi.advanceTimersByTimeAsync(200)
    expect(controller.snapshot.state).toBe('closing')
    await vi.advanceTimersByTimeAsync(20)
    expect(controller.snapshot.state).toBe('closed')

    controller.setOpen(true)
    controller.setOpen(false)
    controller.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('unmounts immediately when reduced motion is active or when reduced motion turns on mid-close', async () => {
    const motion = mockMatchMedia(true)
    const element = document.createElement('div')
    element.style.animationName = 'um-appearance-out'
    element.style.animationDuration = '200ms'
    document.body.append(element)

    const onExitComplete = vi.fn()
    const controller = new PresenceController({ open: true, onExitComplete })
    controller.setElement(element)

    controller.setOpen(false)
    expect(controller.snapshot).toEqual({ present: false, state: 'closed' })
    expect(onExitComplete).toHaveBeenCalledTimes(1)

    // Now test toggling reduced motion while closing
    motion.set(false)
    controller.setOpen(true)
    controller.setOpen(false)
    await Promise.resolve()
    expect(controller.snapshot).toEqual({ present: true, state: 'closing' })

    motion.set(true)
    expect(controller.snapshot).toEqual({ present: false, state: 'closed' })
    expect(onExitComplete).toHaveBeenCalledTimes(2)

    controller.dispose()
  })

  it('handles interrupted closing cleanly and ignores stale end events', async () => {
    mockMatchMedia(false)
    const element = document.createElement('div')
    element.style.transitionProperty = 'opacity'
    element.style.transitionDuration = '0.2s'
    document.body.append(element)

    const onExitComplete = vi.fn()
    const controller = new PresenceController({ open: true, onExitComplete })
    controller.setElement(element)

    controller.setOpen(false)
    await Promise.resolve()
    expect(controller.snapshot).toEqual({ present: true, state: 'closing' })

    // Reopen before transition ends
    controller.setOpen(true)
    expect(controller.snapshot).toEqual({ present: true, state: 'open' })

    // Stale transitionend and elapsed timer must not close the reopened element
    element.dispatchEvent(new Event('transitionend', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(500)
    expect(controller.snapshot).toEqual({ present: true, state: 'open' })
    expect(onExitComplete).not.toHaveBeenCalled()

    controller.dispose()
  })

  it('closes after two frames when nothing animates, and uses the CSS times without the Web Animations API', async () => {
    mockMatchMedia(false)
    const plain = document.createElement('div')
    document.body.append(plain)
    const onExitComplete = vi.fn()
    const controller = new PresenceController({ open: true, onExitComplete })
    controller.setElement(plain)
    controller.setOpen(false)
    expect(controller.snapshot.state).toBe('closing')
    await twoFrames()
    expect(controller.snapshot.state).toBe('closed')
    expect(onExitComplete).toHaveBeenCalledTimes(1)

    controller.setOpen(true)
    plain.style.cssText = 'animation-name: fade-out; animation-duration: 0.12s; animation-delay: 30ms'
    controller.setOpen(false)
    await twoFrames()
    await vi.advanceTimersByTimeAsync(140)
    expect(controller.snapshot.state).toBe('closing')
    await vi.advanceTimersByTimeAsync(10)
    expect(controller.snapshot.state).toBe('closed')
    controller.dispose()
  })
})
