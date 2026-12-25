import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { observeLongPress } from '../long-press.js'

function pointerEvent(type: string, init: PointerEventInit = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    clientX: { value: init.clientX ?? 0 },
    clientY: { value: init.clientY ?? 0 },
    button: { value: init.button ?? 0 },
    isPrimary: { value: init.isPrimary ?? true },
    pointerType: { value: init.pointerType ?? 'touch' },
  })
  return event
}

describe('observeLongPress', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    document.body.replaceChildren()
    vi.useRealTimers()
  })

  it('fires after delay, toggles data-long-pressing, and swallows trailing click and contextmenu', async () => {
    const btn = document.createElement('button')
    document.body.append(btn)

    const onLongPress = vi.fn()
    const onClick = vi.fn()
    btn.addEventListener('click', onClick)

    const stop = observeLongPress(btn, { delay: 400, onLongPress })

    btn.dispatchEvent(pointerEvent('pointerdown', { clientX: 50, clientY: 50 }))
    expect(btn.getAttribute('data-long-pressing')).toBe('true')

    await vi.advanceTimersByTimeAsync(399)
    expect(onLongPress).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(onLongPress).toHaveBeenCalledTimes(1)
    expect(onLongPress.mock.calls[0]![0].source).toBe('pointer')
    expect(btn.hasAttribute('data-long-pressing')).toBe(false)

    // Context menu and trailing click are suppressed right after long press
    const ctx = new Event('contextmenu', { bubbles: true, cancelable: true })
    btn.dispatchEvent(ctx)
    expect(ctx.defaultPrevented).toBe(true)

    btn.click()
    expect(onClick).not.toHaveBeenCalled()

    stop()
  })

  it('cancels on pointer movement beyond threshold and on early release', async () => {
    const btn = document.createElement('button')
    document.body.append(btn)

    const onLongPress = vi.fn()
    const onCancel = vi.fn()
    const stop = observeLongPress(btn, { delay: 400, threshold: 8, onLongPress, onCancel })

    // Move past threshold cancels with reason 'move'
    btn.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }))
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 25, clientY: 10 }))
    await vi.advanceTimersByTimeAsync(500)
    expect(onLongPress).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'pointer', reason: 'move' }))

    // Early release cancels with reason 'up'
    btn.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }))
    await vi.advanceTimersByTimeAsync(200)
    document.dispatchEvent(pointerEvent('pointerup', { clientX: 10, clientY: 10 }))
    await vi.advanceTimersByTimeAsync(300)
    expect(onLongPress).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'pointer', reason: 'up' }))

    stop()
  })

  it('supports keyboard hold (Space / Enter), ignores key repeat, and cancels on Escape or early keyup', async () => {
    const btn = document.createElement('button')
    document.body.append(btn)

    const onLongPress = vi.fn()
    const onCancel = vi.fn()
    const stop = observeLongPress(btn, { delay: 300, onLongPress, onCancel })

    // Early Escape cancels keyboard hold
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true }))
    await vi.advanceTimersByTimeAsync(150)
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await vi.advanceTimersByTimeAsync(200)
    expect(onLongPress).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'keyboard', reason: 'escape' }))

    // Sustained Enter triggers keyboard long press
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await vi.advanceTimersByTimeAsync(300)
    expect(onLongPress).toHaveBeenCalledTimes(1)
    expect(onLongPress.mock.calls[0]![0].source).toBe('keyboard')

    stop()
  })
})
