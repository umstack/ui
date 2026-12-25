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

    // The finger rests a while longer. The menu and the click come with the release.
    await vi.advanceTimersByTimeAsync(700)
    const ctx = new Event('contextmenu', { bubbles: true, cancelable: true })
    btn.dispatchEvent(ctx)
    expect(ctx.defaultPrevented).toBe(true)

    document.dispatchEvent(pointerEvent('pointerup', { clientX: 50, clientY: 50 }))
    btn.click()
    expect(onClick).not.toHaveBeenCalled()

    // The next click is a new one.
    await vi.advanceTimersByTimeAsync(0)
    btn.click()
    expect(onClick).toHaveBeenCalledTimes(1)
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

  function key(target: Element, type: 'keydown' | 'keyup', name: string, repeat = false) {
    const event = new KeyboardEvent(type, { key: name, repeat, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    return event
  }

  it('keeps the normal click of a short key press', async () => {
    const btn = document.createElement('button')
    document.body.append(btn)
    const onClick = vi.fn()
    btn.addEventListener('click', onClick)
    const stop = observeLongPress(btn, { delay: 300 })

    // Enter clicks on key down in a browser, so the helper moves that click to the release.
    expect(key(btn, 'keydown', 'Enter').defaultPrevented).toBe(true)
    expect(key(btn, 'keydown', 'Enter', true).defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
    key(btn, 'keyup', 'Enter')
    expect(onClick).toHaveBeenCalledTimes(1)

    // Space clicks a button on key up by itself, if nothing prevents it.
    expect(key(btn, 'keydown', ' ').defaultPrevented).toBe(false)
    expect(key(btn, 'keyup', ' ').defaultPrevented).toBe(false)
    stop()
  })

  it('keeps the held key away from a control that the long press focused', async () => {
    const btn = document.createElement('button')
    const menuItem = document.createElement('button')
    document.body.append(btn, menuItem)
    const stop = observeLongPress(btn, { delay: 300, onLongPress: () => menuItem.focus() })
    for (const name of ['Enter', ' ']) {
      btn.focus()
      key(btn, 'keydown', name)
      await vi.advanceTimersByTimeAsync(300)
      expect(document.activeElement).toBe(menuItem)
      expect(key(menuItem, 'keydown', name, true).defaultPrevented).toBe(true)
      expect(key(menuItem, 'keyup', name).defaultPrevented).toBe(true)
      await vi.advanceTimersByTimeAsync(0)
      expect(key(menuItem, 'keydown', name).defaultPrevented).toBe(false)
    }
    stop()
  })

  it('leaves text fields inside the element alone', async () => {
    const row = document.createElement('div')
    const field = document.createElement('input')
    row.append(field)
    document.body.append(row)
    const onLongPress = vi.fn()
    const stop = observeLongPress(row, { delay: 300, onLongPress })
    expect(key(field, 'keydown', ' ').defaultPrevented).toBe(false)
    field.dispatchEvent(pointerEvent('pointerdown'))
    await vi.advanceTimersByTimeAsync(300)
    expect(onLongPress).not.toHaveBeenCalled()
    stop()
  })

  it('leaves nothing behind when it stops during a press or before the release', async () => {
    const btn = document.createElement('button')
    document.body.append(btn)
    const onLongPress = vi.fn()
    const onCancel = vi.fn()
    observeLongPress(btn, { onLongPress, onCancel })()
    expect(onCancel).not.toHaveBeenCalled()

    const stopEarly = observeLongPress(btn, { onLongPress, onCancel })
    btn.dispatchEvent(pointerEvent('pointerdown'))
    stopEarly()
    expect(onCancel).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ reason: 'dispose' }))
    expect(vi.getTimerCount()).toBe(0)

    const stopLate = observeLongPress(btn, { onLongPress })
    key(btn, 'keydown', 'Enter')
    await vi.advanceTimersByTimeAsync(500)
    stopLate()
    expect(key(btn, 'keydown', 'Enter', true).defaultPrevented).toBe(false)
  })
})
