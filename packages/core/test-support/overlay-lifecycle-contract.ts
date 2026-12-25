import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createOverlayQueue, getDialogQueue, getOverlayStack, isOverlayScrollLocked, type OverlayQueue } from '../src/overlay-queue.js'

export interface OverlayLifecycleScenario {
  /** Mount two modal dialogs (outer + inner) to test nested Escape order, focus return, and scroll lock. */
  mountNested(host: HTMLElement): Promise<{
    openOuter(): void | Promise<void>
    openInner(): void | Promise<void>
    outerDialog(): HTMLDialogElement
    innerDialog(): HTMLDialogElement
    innerTrigger(): HTMLElement
    flush(): void | Promise<void>
    destroy(): void | Promise<void>
  }>
  /** Mount two queued dialogs sharing the given queue to verify they never open simultaneously. */
  mountQueued(host: HTMLElement, queue: OverlayQueue): Promise<{
    openFirst(): void | Promise<void>
    openSecond(): void | Promise<void>
    closeFirst(): void | Promise<void>
    unmountFirst(): void | Promise<void>
    firstDialog(): HTMLDialogElement | null
    secondDialog(): HTMLDialogElement
    flush(): void | Promise<void>
    destroy(): void | Promise<void>
  }>
  /** Mount a non-modal Drawer (item 596). */
  mountNonModalDrawer(host: HTMLElement): Promise<{
    dialog(): HTMLDialogElement
    flush(): void | Promise<void>
    destroy(): void | Promise<void>
  }>
  /** Mount a movable + fullScreenOnMobile Modal (items 597, 598). */
  mountEnhancedModal(host: HTMLElement): Promise<{
    dialog(): HTMLDialogElement
    header(): HTMLElement
    flush(): void | Promise<void>
    destroy(): void | Promise<void>
  }>
}

/**
 * Shared cross-adapter contract for overlay queue (609), nested Escape order,
 * focus return, scroll lock, unmount cleanup, non-modal drawer (596),
 * movable modal (597), and full-screen mobile modal (598).
 */
export function overlayLifecycleContract(name: string, scenario: OverlayLifecycleScenario) {
  describe(`${name} overlay lifecycle contract`, () => {
    let host: HTMLElement
    let opener: HTMLButtonElement
    let destroy: (() => void | Promise<void>) | undefined

    beforeEach(() => {
      Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
        show: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
        close: {
          configurable: true,
          value(this: HTMLDialogElement, value = this.returnValue) {
            if (!this.open) return
            this.returnValue = value
            this.open = false
            queueMicrotask(() => this.dispatchEvent(new Event('close')))
          },
        },
      })
      opener = document.createElement('button')
      opener.textContent = 'Open overlay'
      host = document.createElement('div')
      document.body.append(opener, host)
      opener.focus()
    })

    afterEach(async () => {
      await destroy?.()
      destroy = undefined
      getDialogQueue(document).clear()
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'show')
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
      document.body.replaceChildren()
      document.documentElement.removeAttribute('data-um-scroll-locked')
      document.documentElement.style.overflow = ''
      document.documentElement.style.paddingInlineEnd = ''
    })

    it('closes nested overlays in LIFO Escape order, restores focus step-by-step, and ref-counts scroll lock', async () => {
      const view = await scenario.mountNested(host)
      destroy = view.destroy

      await view.openOuter()
      await view.flush()
      expect(view.outerDialog().open).toBe(true)
      expect(isOverlayScrollLocked(document)).toBe(true)

      view.innerTrigger().focus()
      await view.openInner()
      await view.flush()
      expect(view.innerDialog().open).toBe(true)
      expect(getOverlayStack(document).length).toBe(2)

      // First Escape closes only the inner overlay.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view.flush()
      expect(view.innerDialog().open).toBe(false)
      expect(view.outerDialog().open).toBe(true)
      expect(document.activeElement).toBe(view.innerTrigger())
      expect(isOverlayScrollLocked(document)).toBe(true)

      // Second Escape closes the outer overlay and restores focus to opener.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view.flush()
      expect(view.outerDialog().open).toBe(false)
      expect(document.activeElement).toBe(opener)
      expect(isOverlayScrollLocked(document)).toBe(false)
      expect(getOverlayStack(document).length).toBe(0)
    })

    it('cleans up scroll lock, overlay stack, and focus restoration on unmount while open', async () => {
      const view = await scenario.mountNested(host)
      destroy = view.destroy

      await view.openOuter()
      await view.flush()
      expect(view.outerDialog().open).toBe(true)
      expect(isOverlayScrollLocked(document)).toBe(true)

      await view.destroy()
      destroy = undefined
      expect(isOverlayScrollLocked(document)).toBe(false)
      expect(getOverlayStack(document).length).toBe(0)
      expect(document.activeElement).toBe(opener)
    })

    it('queues dialogs so two queued dialogs never open simultaneously and promotes on close or unmount', async () => {
      const queue = createOverlayQueue()
      const view = await scenario.mountQueued(host, queue)
      destroy = view.destroy

      await view.openFirst()
      await view.openSecond()
      await view.flush()

      expect(view.firstDialog()?.open).toBe(true)
      expect(view.secondDialog().open).toBe(false)

      await view.closeFirst()
      await view.flush()
      expect(view.firstDialog()?.open).toBe(false)
      expect(view.secondDialog().open).toBe(true)

      // Also verify unmount promotion with a fresh queue.
      await view.destroy()
      const queue2 = createOverlayQueue()
      const view2 = await scenario.mountQueued(host, queue2)
      destroy = view2.destroy
      await view2.openFirst()
      await view2.openSecond()
      await view2.flush()
      expect(view2.firstDialog()?.open).toBe(true)
      expect(view2.secondDialog().open).toBe(false)

      await view2.unmountFirst()
      await view2.flush()
      expect(view2.secondDialog().open).toBe(true)
    })

    it('opens a non-modal drawer without scroll lock while still supporting Escape dismissal', async () => {
      const view = await scenario.mountNonModalDrawer(host)
      destroy = view.destroy
      await view.flush()

      const dialog = view.dialog()
      expect(dialog.open).toBe(true)
      expect(dialog.getAttribute('aria-modal')).toBe('false')
      expect(dialog.hasAttribute('data-non-modal')).toBe(true)
      expect(isOverlayScrollLocked(document)).toBe(false)

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view.flush()
      expect(dialog.open).toBe(false)
    })

    it('supports movable dialog drag + keyboard movement and fullScreenOnMobile attribute', async () => {
      const view = await scenario.mountEnhancedModal(host)
      destroy = view.destroy
      await view.flush()

      const dialog = view.dialog()
      const header = view.header()
      expect(dialog.open).toBe(true)
      expect(dialog.hasAttribute('data-movable')).toBe(true)
      expect(dialog.hasAttribute('data-fullscreen-mobile')).toBe(true)

      header.focus()
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
      expect(dialog.style.getPropertyValue('--dialog-x')).toBe('16px')
      expect(dialog.style.getPropertyValue('--dialog-y')).toBe('48px')

      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
      expect(dialog.style.getPropertyValue('--dialog-x')).toBe('')
      expect(dialog.style.getPropertyValue('--dialog-y')).toBe('')
    })
  })
}
