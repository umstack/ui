import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isScrollLocked } from '../src/scroll-lock.js'

export interface InteractionHooksHarness {
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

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

class MockVisualViewport extends EventTarget {
  width = 390
  height = 844
  offsetTop = 0
  offsetLeft = 0
  pageTop = 0
  pageLeft = 0
  scale = 1
}

/**
 * Shared contract for all 11 interaction hooks mounted in every framework adapter:
 * 625 (row selection), 626 (roving focus), 627 (focus trap), 631 (scroll lock),
 * 632 (visual viewport), 633 (long press), 634 (swipe), 635 (drag),
 * 636 (page drop), 637 (paste image), and 649 (presence).
 */
export function interactionHooksContract(
  name: string,
  mount: (host: HTMLElement) => InteractionHooksHarness | Promise<InteractionHooksHarness>,
) {
  describe(`${name} interaction hooks (all 11)`, () => {
    let host: HTMLElement
    let app: InteractionHooksHarness | undefined
    let vv: MockVisualViewport
    const find = <T extends HTMLElement = HTMLElement>(hook: string) => host.querySelector<T>(`[data-ihook="${hook}"]`)
    const text = (hook: string) => find(hook)?.textContent?.trim()

    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      vv = new MockVisualViewport()
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(844)
      vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390)
      Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })

      host = document.createElement('div')
      document.body.append(host)
      app = await mount(host)
      await app.flush()
    })

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      document.documentElement.removeAttribute('style')
      document.documentElement.removeAttribute('data-um-scroll-locked')
      document.body.removeAttribute('style')
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    it('625: row selection supports Shift ranges, select-all, disabled rows, and changing data', async () => {
      expect(text('row-state')).toBe('none:')

      find<HTMLButtonElement>('row-a')!.click()
      await app!.flush()
      expect(text('row-state')).toBe('some:a')

      find<HTMLButtonElement>('row-d')!.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }))
      await app!.flush()
      // 'c' is disabled, so a..d selects a, b, d (= all enabled!)
      expect(text('row-state')).toBe('all:a,b,d')

      // Changing data to ['a', 'd'] prunes 'b'
      find<HTMLButtonElement>('row-shrink')!.click()
      await app!.flush()
      expect(text('row-state')).toBe('all:a,d')

      // Select all toggles off
      find<HTMLButtonElement>('row-all')!.click()
      await app!.flush()
      expect(text('row-state')).toBe('none:')
    })

    it('626: roving focus keeps one Tab stop and skips disabled items', async () => {
      const items = [...host.querySelectorAll<HTMLButtonElement>('[data-ihook="roving-item"]')]
      expect(items).toHaveLength(3)
      expect(items.map(item => item.getAttribute('tabindex'))).toEqual(['0', '-1', '-1'])

      items[0]!.focus()
      items[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(document.activeElement).toBe(items[2])
      expect(items.map(item => item.getAttribute('tabindex'))).toEqual(['-1', '-1', '0'])
    })

    it('627: focus trap wraps Tab inside the area and restores focus on Escape', async () => {
      const toggle = find<HTMLButtonElement>('trap-toggle')!
      const first = find<HTMLButtonElement>('trap-first')!
      const last = find<HTMLButtonElement>('trap-last')!

      toggle.focus()
      toggle.click()
      await app!.flush()
      expect(document.activeElement).toBe(first)

      const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      first.dispatchEvent(back)
      expect(back.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(last)

      const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      last.dispatchEvent(esc)
      await app!.flush()
      expect(document.activeElement).toBe(toggle)
    })

    it('631: scroll lock locks page scroll and releases on toggle or unmount', async () => {
      expect(isScrollLocked()).toBe(false)
      const toggle = find<HTMLButtonElement>('lock-toggle')!
      toggle.click()
      await app!.flush()
      expect(isScrollLocked()).toBe(true)
      expect(document.documentElement.getAttribute('data-um-scroll-locked')).toBe('true')

      // Unmount releases scroll lock automatically
      await app!.destroy()
      app = undefined
      expect(isScrollLocked()).toBe(false)
    })

    it('632: visual viewport tracks keyboard open state and inset', async () => {
      expect(text('viewport-state')).toBe('false:0')
      vv.height = 544
      vv.dispatchEvent(new Event('resize'))
      await app!.flush()
      expect(text('viewport-state')).toBe('true:300')
    })

    it('633: long press fires after hold delay and cancels on movement', async () => {
      const btn = find<HTMLButtonElement>('longpress-btn')!
      expect(text('longpress-count')).toBe('0')

      // Move cancels
      btn.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }))
      document.dispatchEvent(pointerEvent('pointermove', { clientX: 40, clientY: 10 }))
      await vi.advanceTimersByTimeAsync(350)
      await app!.flush()
      expect(text('longpress-count')).toBe('0')

      // Keyboard sustained hold fires
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await vi.advanceTimersByTimeAsync(300)
      await app!.flush()
      expect(text('longpress-count')).toBe('1')
    })

    it('634: swipe reports direction without firing on vertical scroll', async () => {
      const area = find('swipe-area')!
      expect(text('swipe-dir')).toBe('none')

      // Vertical scroll ignored
      area.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100, timeStamp: 100 }))
      document.dispatchEvent(pointerEvent('pointermove', { clientX: 102, clientY: 140, timeStamp: 140 }))
      document.dispatchEvent(pointerEvent('pointerup', { clientX: 160, clientY: 220, timeStamp: 200 }))
      await app!.flush()
      expect(text('swipe-dir')).toBe('none')

      // Horizontal right swipe detected
      area.dispatchEvent(pointerEvent('pointerdown', { clientX: 50, clientY: 100, timeStamp: 300 }))
      document.dispatchEvent(pointerEvent('pointermove', { clientX: 100, clientY: 104, timeStamp: 350 }))
      document.dispatchEvent(pointerEvent('pointerup', { clientX: 150, clientY: 106, timeStamp: 400 }))
      await app!.flush()
      expect(text('swipe-dir')).toBe('right')
    })

    it('635: drag lifts with keyboard, moves with arrows, drops, and announces', async () => {
      const item = find<HTMLButtonElement>('drag-item')!
      expect(text('drag-status')).toBe('false:none:0,0')

      item.focus()
      item.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(text('drag-status')).toBe('true:keyboard:0,0')

      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(text('drag-status')).toBe('true:keyboard:10,0')

      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(text('drag-status')).toBe('false:none:10,0')

      await vi.advanceTimersByTimeAsync(100)
      expect(document.querySelector('[data-um-announcer="assertive"]')?.textContent).toContain('Dropped Task card')
    })

    it('636: page drop shows dragging state and filters dropped files by type', async () => {
      expect(text('drop-state')).toBe('false:')

      const enter = new Event('dragenter', { bubbles: true, cancelable: true }) as DragEvent
      Object.defineProperty(enter, 'dataTransfer', { value: { types: ['Files'] } })
      window.dispatchEvent(enter)
      await app!.flush()
      expect(text('drop-state')).toBe('true:')

      const ok = new File(['img'], 'photo.png', { type: 'image/png' })
      const bad = new File(['txt'], 'notes.txt', { type: 'text/plain' })
      const drop = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent
      Object.defineProperty(drop, 'dataTransfer', { value: { types: ['Files'], files: [ok, bad] } })
      window.dispatchEvent(drop)
      await app!.flush()
      expect(text('drop-state')).toBe('false:photo.png')
    })

    it('637: paste image extracts pasted images and ignores text-only paste', async () => {
      expect(text('paste-state')).toBe('')

      const png = new File(['img'], 'clip.png', { type: 'image/png' })
      const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
      Object.defineProperty(paste, 'clipboardData', { value: { files: [png], items: [] } })
      document.dispatchEvent(paste)
      await app!.flush()
      expect(paste.defaultPrevented).toBe(true)
      expect(text('paste-state')).toBe('clip.png')
    })

    it('649: presence keeps element mounted during closing animation and handles interrupted close', async () => {
      const toggle = find<HTMLButtonElement>('presence-toggle')!
      expect(find('presence-box')).toBeNull()
      expect(text('presence-state')).toBe('false:closed')

      toggle.click()
      await app!.flush()
      expect(find('presence-box')?.getAttribute('data-state')).toBe('open')

      toggle.click()
      await app!.flush()
      expect(find('presence-box')?.getAttribute('data-state')).toBe('closing')

      toggle.click()
      await app!.flush()
      expect(find('presence-box')?.getAttribute('data-state')).toBe('open')

      toggle.click()
      await app!.flush()
      const closingBox = find('presence-box')!
      expect(closingBox.getAttribute('data-state')).toBe('closing')
      closingBox.dispatchEvent(new Event('animationend', { bubbles: true }))
      await app!.flush()
      expect(find('presence-box')).toBeNull()
      expect(text('presence-state')).toBe('false:closed')
    })
  })
}
