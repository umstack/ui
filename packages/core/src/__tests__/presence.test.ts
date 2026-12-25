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

describe('PresenceController', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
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

  it('keeps the element mounted until its own animationend fires and ignores child animationend', async () => {
    mockMatchMedia(false)
    const element = document.createElement('div')
    const child = document.createElement('span')
    element.append(child)
    element.style.animationName = 'um-appearance-out'
    element.style.animationDuration = '150ms'
    document.body.append(element)

    const onChange = vi.fn()
    const onExitComplete = vi.fn()
    const controller = new PresenceController({ open: true, onChange, onExitComplete })
    controller.setElement(element)

    controller.setOpen(false)
    await Promise.resolve()
    expect(controller.snapshot).toEqual({ present: true, state: 'closing' })
    expect(onExitComplete).not.toHaveBeenCalled()

    // Child event bubbles up — must be ignored
    child.dispatchEvent(new Event('animationend', { bubbles: true }))
    expect(controller.snapshot).toEqual({ present: true, state: 'closing' })

    // Own animationend finishes closing
    element.dispatchEvent(new Event('animationend', { bubbles: true }))
    expect(controller.snapshot).toEqual({ present: false, state: 'closed' })
    expect(onExitComplete).toHaveBeenCalledTimes(1)

    controller.dispose()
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

  it('closes immediately when no CSS animation or transition exists and falls back if an event is dropped', async () => {
    mockMatchMedia(false)
    const plain = document.createElement('div')
    document.body.append(plain)

    const onExitComplete = vi.fn()
    const plainCtrl = new PresenceController({ open: true, onExitComplete })
    plainCtrl.setElement(plain)
    plainCtrl.setOpen(false)
    await Promise.resolve()
    expect(plainCtrl.snapshot).toEqual({ present: false, state: 'closed' })
    expect(onExitComplete).toHaveBeenCalledTimes(1)
    plainCtrl.dispose()

    // Fallback timeout finishes if animationend never arrives
    const animated = document.createElement('div')
    animated.style.animationName = 'fade-out'
    animated.style.animationDuration = '120ms'
    document.body.append(animated)
    const fallbackCtrl = new PresenceController({ open: true })
    fallbackCtrl.setElement(animated)
    fallbackCtrl.setOpen(false)
    await Promise.resolve()
    expect(fallbackCtrl.snapshot).toEqual({ present: true, state: 'closing' })

    await vi.advanceTimersByTimeAsync(200)
    expect(fallbackCtrl.snapshot).toEqual({ present: false, state: 'closed' })
    fallbackCtrl.dispose()
  })
})
