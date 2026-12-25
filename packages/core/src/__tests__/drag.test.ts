import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { observeDrag } from '../drag.js'

function pointerEvent(type: string, init: PointerEventInit = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    clientX: { value: init.clientX ?? 0 },
    clientY: { value: init.clientY ?? 0 },
    button: { value: init.button ?? 0 },
    isPrimary: { value: init.isPrimary ?? true },
    pointerType: { value: init.pointerType ?? 'mouse' },
  })
  return event
}

describe('observeDrag', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('starts pointer drag only past threshold, tracks delta, swallows trailing click, and announces', async () => {
    const item = document.createElement('div')
    item.textContent = 'Sprint card'
    document.body.append(item)

    const onStart = vi.fn()
    const onMove = vi.fn()
    const onEnd = vi.fn()
    const onClick = vi.fn()
    item.addEventListener('click', onClick)

    const stop = observeDrag(item, { threshold: 6, onStart, onMove, onEnd })

    // Below threshold stays a normal click
    item.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 13, clientY: 12 }))
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 13, clientY: 12 }))
    item.click()
    expect(onStart).not.toHaveBeenCalled()
    expect(onClick).toHaveBeenCalledTimes(1)

    // Above threshold starts drag and swallows trailing click
    item.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10, pointerType: 'touch' }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 20, clientY: 25, pointerType: 'touch' }))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(item.getAttribute('data-dragging')).toBe('pointer')
    expect(onStart.mock.calls[0]![0].delta).toEqual({ x: 10, y: 15 })

    document.dispatchEvent(pointerEvent('pointermove', { clientX: 40, clientY: 50, pointerType: 'touch' }))
    expect(onMove).toHaveBeenCalledTimes(1)
    expect(onMove.mock.calls[0]![0].delta).toEqual({ x: 30, y: 40 })

    document.dispatchEvent(pointerEvent('pointerup', { clientX: 45, clientY: 55, pointerType: 'touch' }))
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onEnd.mock.calls[0]![0].delta).toEqual({ x: 35, y: 45 })
    expect(item.hasAttribute('data-dragging')).toBe(false)

    // Trailing click is swallowed
    item.click()
    expect(onClick).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(100)
    expect(document.querySelector('[data-um-announcer="assertive"]')?.textContent).toBe('Dropped Sprint card.')

    stop()
    expect(document.querySelector('[data-um-announcer]')).toBeNull()
  })

  it('cancels pointer drag on Escape or pointercancel and clamps to axis', () => {
    const item = document.createElement('div')
    document.body.append(item)

    const onCancel = vi.fn()
    const onMove = vi.fn()
    const stop = observeDrag(item, { axis: 'x', onCancel, onMove })

    item.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 12, clientY: 50 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 30, clientY: 80 }))
    expect(onMove.mock.calls[0]![0].delta).toEqual({ x: 30, y: 0 })

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(item.hasAttribute('data-dragging')).toBe(false)

    stop()
  })

  it('supports keyboard lift, RTL-aware arrow movement, Shift fast step, drop, cancel, and announcements', async () => {
    const item = document.createElement('button')
    item.type = 'button'
    item.textContent = 'Картка 1'
    item.dir = 'rtl'
    document.body.append(item)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration)

    const onStart = vi.fn()
    const onMove = vi.fn()
    const onEnd = vi.fn()
    const onCancel = vi.fn()

    const stop = observeDrag(item, { keyboardStep: 10, onStart, onMove, onEnd, onCancel })
    item.focus()

    // Lift with Space
    item.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(item.getAttribute('data-dragging')).toBe('keyboard')
    await vi.advanceTimersByTimeAsync(100)
    expect(document.querySelector('[data-um-announcer="assertive"]')?.textContent).toContain('Picked up Картка 1')

    // RTL ArrowLeft moves +10, Shift+ArrowDown moves +40
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(onMove.mock.calls[0]![0].delta).toEqual({ x: 10, y: 0 })

    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    expect(onMove.mock.calls[1]![0].delta).toEqual({ x: 10, y: 40 })

    // Drop with Enter
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onEnd.mock.calls[0]![0].delta).toEqual({ x: 10, y: 40 })
    expect(item.hasAttribute('data-dragging')).toBe(false)

    // Lift again and cancel with Escape
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(item.hasAttribute('data-dragging')).toBe(false)

    stop()
  })

  it('respects handle selector and ignores nested interactive controls', () => {
    const card = document.createElement('div')
    const handle = document.createElement('span')
    handle.dataset.handle = 'true'
    const button = document.createElement('button')
    card.append(handle, button)
    document.body.append(card)

    const onStart = vi.fn()
    const stop = observeDrag(card, { handle: '[data-handle]', onStart })

    button.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 20, clientY: 0 }))
    expect(onStart).not.toHaveBeenCalled()

    handle.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 20, clientY: 0 }))
    expect(onStart).toHaveBeenCalledTimes(1)

    stop()
  })

  const touchMove = (x: number, y: number) => {
    const event = new Event('touchmove', { bubbles: true, cancelable: true }) as TouchEvent
    Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] })
    return event
  }

  it('stops the page from scrolling with the finger only while it drags along its axis', () => {
    const item = document.createElement('div')
    document.body.append(item)
    const stop = observeDrag(item, { axis: 'x' })
    const before = touchMove(20, 0)
    item.dispatchEvent(before)
    expect(before.defaultPrevented).toBe(false)

    item.dispatchEvent(pointerEvent('pointerdown', { pointerType: 'touch' }))
    const across = touchMove(2, 20)
    item.dispatchEvent(across)
    expect(across.defaultPrevented).toBe(false)
    const along = touchMove(20, 2)
    item.dispatchEvent(along)
    expect(along.defaultPrevented).toBe(true)
    stop()
  })

  it('swallows the Space release of the drop as well as of the lift', () => {
    const item = document.createElement('button')
    document.body.append(item)
    const stop = observeDrag(item)
    for (let press = 0; press < 2; press++) {
      item.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
      const up = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })
      item.dispatchEvent(up)
      expect(up.defaultPrevented).toBe(true)
    }
    stop()
  })

  it('cancels a drag that is still going on when it stops, without an announcement or a listener left', async () => {
    const item = document.createElement('div')
    document.body.append(item)
    const onCancel = vi.fn()
    const onStateChange = vi.fn()
    const onMove = vi.fn()
    const stop = observeDrag(item, { onCancel, onStateChange, onMove })
    item.dispatchEvent(pointerEvent('pointerdown'))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 20 }))
    stop()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.lastCall![0]).toMatchObject({ dragging: false, delta: { x: 0, y: 0 } })
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 40 }))
    expect(onMove).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
    expect(document.querySelector('[data-um-announcer]')).toBeNull()
  })
})
