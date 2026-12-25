import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

export interface InteractionHooksHarness {
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/**
 * Shared contract for interaction hooks mounted in every framework adapter:
 *
 * - `[data-ihook="roving"]` with 3 `<button data-ihook="roving-item">` (index 1 disabled)
 * - `button[data-ihook="trap-toggle"]` toggles focus trap on `[data-ihook="trap-box"]` containing
 *   `button[data-ihook="trap-first"]` and `button[data-ihook="trap-last"]`, with `onEscape` deactivating it
 * - `button[data-ihook="drag-item"]` wired to drag (`keyboardStep: 10`, `label: 'Task card'`) with
 *   `output[data-ihook="drag-status"]` showing `${dragging}:${mode ?? 'none'}:${delta.x},${delta.y}`
 * - `button[data-ihook="presence-toggle"]` toggles presence (starts `false`), rendering
 *   `[data-ihook="presence-box"][data-state=...]` (with `animation-name: um-appearance-out; animation-duration: 150ms`)
 *   only while `present` is true, and `output[data-ihook="presence-state"]` showing `${present}:${state}`
 */
export function interactionHooksContract(
  name: string,
  mount: (host: HTMLElement) => InteractionHooksHarness | Promise<InteractionHooksHarness>,
) {
  describe(`${name} interaction hooks (626, 627, 635, 649)`, () => {
    let host: HTMLElement
    let app: InteractionHooksHarness | undefined
    const find = <T extends HTMLElement = HTMLElement>(hook: string) => host.querySelector<T>(`[data-ihook="${hook}"]`)
    const text = (hook: string) => find(hook)?.textContent?.trim()

    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
      app = await mount(host)
      await app.flush()
    })

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    it('roving focus keeps one Tab stop and skips disabled items', async () => {
      const items = [...host.querySelectorAll<HTMLButtonElement>('[data-ihook="roving-item"]')]
      expect(items).toHaveLength(3)
      expect(items.map(item => item.getAttribute('tabindex'))).toEqual(['0', '-1', '-1'])

      items[0]!.focus()
      items[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      await app!.flush()
      expect(document.activeElement).toBe(items[2])
      expect(items.map(item => item.getAttribute('tabindex'))).toEqual(['-1', '-1', '0'])
    })

    it('focus trap wraps Tab inside the area and restores focus on Escape', async () => {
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

    it('drag lifts with keyboard, moves with arrows, drops, and announces', async () => {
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

    it('presence keeps element mounted during closing animation and handles interrupted close', async () => {
      const toggle = find<HTMLButtonElement>('presence-toggle')!
      expect(find('presence-box')).toBeNull()
      expect(text('presence-state')).toBe('false:closed')

      // Open
      toggle.click()
      await app!.flush()
      const box = find('presence-box')!
      expect(box).not.toBeNull()
      expect(box.getAttribute('data-state')).toBe('open')

      // Start closing
      toggle.click()
      await app!.flush()
      expect(find('presence-box')?.getAttribute('data-state')).toBe('closing')

      // Interrupt closing by reopening
      toggle.click()
      await app!.flush()
      expect(find('presence-box')?.getAttribute('data-state')).toBe('open')

      // Close again and let animationend finish unmount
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
