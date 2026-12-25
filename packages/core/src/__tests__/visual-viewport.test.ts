import { afterEach, describe, expect, it, vi } from 'vitest'
import { getVisualViewportState, observeVisualViewport, SERVER_VISUAL_VIEWPORT } from '../visual-viewport.js'

class MockVisualViewport extends EventTarget {
  width = 390
  height = 844
  offsetTop = 0
  offsetLeft = 0
  pageTop = 0
  pageLeft = 0
  scale = 1
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('visualViewport', () => {
  it('returns the frozen server snapshot when window is unavailable', () => {
    vi.stubGlobal('window', undefined)
    expect(getVisualViewportState()).toEqual(SERVER_VISUAL_VIEWPORT)
    expect(() => observeVisualViewport(() => {})()).not.toThrow()
  })

  it('tracks keyboard inset and ignores pinch-zoom shrinkage', () => {
    const vv = new MockVisualViewport()
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(844)
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390)
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })

    const states: ReturnType<typeof getVisualViewportState>[] = []
    const stop = observeVisualViewport(state => states.push(state), { keyboardThreshold: 120 })

    expect(states).toHaveLength(1)
    expect(states[0]!.keyboardOpen).toBe(false)
    expect(states[0]!.keyboardInset).toBe(0)

    // Keyboard opens (300px tall)
    vv.height = 544
    vv.dispatchEvent(new Event('resize'))
    expect(states).toHaveLength(2)
    expect(states[1]!.keyboardOpen).toBe(true)
    expect(states[1]!.keyboardInset).toBe(300)

    // Duplicate event with identical metrics is deduplicated
    vv.dispatchEvent(new Event('resize'))
    expect(states).toHaveLength(2)

    // Pinch-zoom shrinks height but scale > 1, so keyboardOpen must be false
    vv.scale = 2
    vv.height = 422
    vv.dispatchEvent(new Event('resize'))
    expect(states).toHaveLength(3)
    expect(states[2]!.keyboardOpen).toBe(false)
    expect(states[2]!.keyboardInset).toBe(0)

    stop()
    vv.scale = 1
    vv.height = 844
    vv.dispatchEvent(new Event('resize'))
    expect(states).toHaveLength(3)
  })
})
