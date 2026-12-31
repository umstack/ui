import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { pressEscape, stubNativeDialog, type NativeDialogStub } from '../src/__tests__/support/native-dialog.js'
import { createOverlayQueue, getDialogQueue, type OverlayQueue } from '../src/overlay-queue.js'

export interface OverlayLifecycleScenario {
  /** Mount two modal dialogs (outer + inner) without any of the new options, to test nested Escape order and focus return. */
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
  /** Mount an open Modal with `movable`, `moveLabel="Move the window"` and `fullScreenOnMobile` (items 597, 598). */
  mountEnhancedModal(host: HTMLElement): Promise<{
    dialog(): HTMLDialogElement
    flush(): void | Promise<void>
    destroy(): void | Promise<void>
  }>
}

/**
 * Dialogs in every adapter: the queue (609), nested Escape order, focus return, cleanup on unmount, the panel that does
 * not block the page (596), and the window that can be moved and fills a phone (597, 598).
 */
export function overlayLifecycleContract(name: string, scenario: OverlayLifecycleScenario) {
  describe(`${name} overlay lifecycle contract`, () => {
    let host: HTMLElement
    let opener: HTMLButtonElement
    let native: NativeDialogStub
    let destroy: (() => void | Promise<void>) | undefined

    beforeEach(() => {
      native = stubNativeDialog()
      opener = document.createElement('button')
      host = document.createElement('div')
      document.body.append(opener, host)
      opener.focus()
    })

    afterEach(async () => {
      await destroy?.()
      destroy = undefined
      getDialogQueue(document).clear()
      document.body.replaceChildren()
      native.restore()
    })

    it('closes one dialog per Escape, returns focus step by step, and leaves the page alone', async () => {
      const view = await scenario.mountNested(host)
      destroy = view.destroy
      await view.openOuter()
      await view.flush()
      expect(view.outerDialog().open).toBe(true)
      view.innerTrigger().focus()
      await view.openInner()
      await view.flush()
      expect(native.modals).toEqual([view.outerDialog(), view.innerDialog()])
      expect(document.documentElement.getAttributeNames()).toEqual([])

      pressEscape()
      await view.flush()
      await view.flush()
      expect([view.outerDialog().open, view.innerDialog().open]).toEqual([true, false])
      expect(document.activeElement).toBe(view.innerTrigger())
      pressEscape()
      await view.flush()
      await view.flush()
      expect(view.outerDialog().open).toBe(false)
      expect(document.activeElement).toBe(opener)
    })

    it('adds nothing to a dialog without the new options', async () => {
      const view = await scenario.mountNested(host)
      destroy = view.destroy
      await view.openOuter()
      await view.flush()
      const dialog = view.outerDialog()
      for (const attribute of ['data-movable', 'data-fullscreen-mobile', 'data-non-modal']) expect(dialog.hasAttribute(attribute)).toBe(false)
      expect(dialog.querySelector('[data-dialog-move]')).toBeNull()
      expect(getDialogQueue(document).getSnapshot()).toMatchObject({ active: undefined, queued: [] })
    })

    it('gives focus back when it is removed while open', async () => {
      const view = await scenario.mountNested(host)
      destroy = view.destroy
      await view.openOuter()
      await view.flush()
      await view.destroy()
      destroy = undefined
      expect(document.activeElement).toBe(opener)
    })

    it('never opens two queued dialogs at once, and opens the next one after a close', async () => {
      const view = await scenario.mountQueued(host, createOverlayQueue())
      destroy = view.destroy
      await view.openFirst()
      await view.openSecond()
      await view.flush()
      expect([view.firstDialog()!.open, view.secondDialog().open]).toEqual([true, false])
      await view.closeFirst()
      await view.flush()
      expect([view.firstDialog()!.open, view.secondDialog().open]).toEqual([false, true])
    })

    it('opens the next queued dialog when the open one is removed', async () => {
      const view = await scenario.mountQueued(host, createOverlayQueue())
      destroy = view.destroy
      await view.openFirst()
      await view.openSecond()
      await view.unmountFirst()
      await view.flush()
      expect(view.secondDialog().open).toBe(true)
    })

    it('leaves the page usable next to a panel, and closes the panel on Escape from inside', async () => {
      const view = await scenario.mountNonModalDrawer(host)
      destroy = view.destroy
      await view.flush()
      const dialog = view.dialog()
      expect(dialog.open).toBe(true)
      expect(native.modals).toEqual([])
      expect(dialog.getAttribute('aria-modal')).toBe('false')
      expect(dialog.hasAttribute('data-non-modal')).toBe(true)

      opener.focus()
      pressEscape()
      await view.flush()
      expect(dialog.open).toBe(true)
      dialog.querySelector<HTMLElement>('button')!.focus()
      pressEscape()
      await view.flush()
      expect(dialog.open).toBe(false)
    })

    it('moves with its own named button and may fill a phone', async () => {
      const view = await scenario.mountEnhancedModal(host)
      destroy = view.destroy
      await view.flush()
      const dialog = view.dialog()
      expect(dialog.hasAttribute('data-movable')).toBe(true)
      expect(dialog.hasAttribute('data-fullscreen-mobile')).toBe(true)

      const move = dialog.querySelector<HTMLButtonElement>('button[data-dialog-move]')!
      expect(move.getAttribute('aria-label')).toBe('Move the window')
      expect(move.type).toBe('button')
      const position = () => ['--dialog-x', '--dialog-y'].map(property => dialog.style.getPropertyValue(property))
      const press = (key: string, shiftKey = false) => move.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))
      press('ArrowRight')
      press('ArrowDown', true)
      expect(position()).toEqual(['16px', '48px'])
      await view.flush()
      expect(position()).toEqual(['16px', '48px'])
      press('Home')
      expect(position()).toEqual(['', ''])
    })
  })
}
