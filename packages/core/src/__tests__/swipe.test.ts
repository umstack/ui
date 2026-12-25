import { afterEach, describe, expect, it, vi } from 'vitest'
import { observeSwipe } from '../swipe.js'

function pointerEvent(type: string, init: PointerEventInit & { timeStamp?: number } = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    clientX: { value: init.clientX ?? 0 },
    clientY: { value: init.clientY ?? 0 },
    button: { value: init.button ?? 0 },
    isPrimary: { value: init.isPrimary ?? true },
    pointerType: { value: init.pointerType ?? 'touch' },
    timeStamp: { value: init.timeStamp ?? 100 },
  })
  return event
}

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('observeSwipe', () => {
  it('detects horizontal swipes and cancels when vertical scroll dominates', () => {
    const area = document.createElement('div')
    document.body.append(area)

    const onSwipe = vi.fn()
    const onSwipeCancel = vi.fn()
    const stop = observeSwipe(area, { axis: 'horizontal', threshold: 40, onSwipe, onSwipeCancel })

    // Swipe left
    area.dispatchEvent(pointerEvent('pointerdown', { clientX: 200, clientY: 100, timeStamp: 100 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 160, clientY: 105, timeStamp: 150 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 120, clientY: 108, timeStamp: 200 }))
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]![0].direction).toBe('left')
    expect(onSwipe.mock.calls[0]![0].distance).toBe(80)

    // Vertical scroll gesture locks onto scroll during pointermove and must not fire swipe even if the pointer later drifts horizontally
    area.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100, timeStamp: 300 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 104, clientY: 130, timeStamp: 340 }))
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 260, clientY: 140, timeStamp: 400 }))
    expect(onSwipe).toHaveBeenCalledTimes(1)

    stop()
  })

  it('supports vertical and both axes, rejects slow or short gestures, and yields to range inputs', () => {
    const area = document.createElement('div')
    const slider = document.createElement('input')
    slider.type = 'range'
    area.append(slider)
    document.body.append(area)

    const onSwipe = vi.fn()
    const stop = observeSwipe(area, { axis: 'both', threshold: 40, maxDuration: 500, onSwipe })

    // Short gesture ignored
    area.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0, timeStamp: 100 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 20, clientY: 0, timeStamp: 150 }))
    expect(onSwipe).not.toHaveBeenCalled()

    // Slow gesture (> maxDuration) ignored
    area.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0, timeStamp: 100 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 0, clientY: 100, timeStamp: 900 }))
    expect(onSwipe).not.toHaveBeenCalled()

    // Fast swipe down works
    area.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0, timeStamp: 100 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 0, clientY: 30, timeStamp: 140 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 0, clientY: 90, timeStamp: 200 }))
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]![0].direction).toBe('down')

    // Range slider inside area is ignored
    slider.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0, timeStamp: 300 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 100, clientY: 0, timeStamp: 350 }))
    expect(onSwipe).toHaveBeenCalledTimes(1)

    stop()
  })
})
