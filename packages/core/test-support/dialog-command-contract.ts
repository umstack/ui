import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

export type DialogCommandKind = 'modal' | 'drawer' | 'alert-dialog'

export interface DialogCommandHarness {
  container: HTMLElement
  /** The open state as the application sees it. */
  isOpen: () => boolean
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface DialogCommandOptions {
  kind: DialogCommandKind
  /** Must reach the `<dialog>`, because `commandfor` names it. */
  id: string
  /** `false`: the application keeps the dialog closed. */
  accept: boolean
}

/** `<button commandfor command>` must go through the open state of the application in every adapter. */
export function dialogCommandContract(
  name: string,
  mount: (options: DialogCommandOptions) => DialogCommandHarness | Promise<DialogCommandHarness>,
  { canRefuse = true }: { canRefuse?: boolean } = {},
) {
  describe.each(['modal', 'drawer', 'alert-dialog'] as const)(`${name} %s opened by a command button`, kind => {
    const prototype = HTMLDialogElement.prototype
    const originals = (['showModal', 'close'] as const).map(key => [key, Object.getOwnPropertyDescriptor(prototype, key)] as const)
    let app: DialogCommandHarness | undefined

    beforeAll(() => {
      Object.defineProperty(prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true } })
      Object.defineProperty(prototype, 'close', { configurable: true, value(this: HTMLDialogElement, value = this.returnValue) {
        if (!this.open) return
        this.returnValue = value
        this.open = false
        queueMicrotask(() => this.dispatchEvent(new Event('close')))
      } })
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
    })
    afterAll(() => {
      for (const [key, original] of originals) {
        if (original) Object.defineProperty(prototype, key, original)
        else Reflect.deleteProperty(prototype, key)
      }
    })

    /** What a browser does for a pressed button: the event first, then its own action unless prevented. */
    async function press(dialog: HTMLDialogElement, command: 'show-modal' | 'close') {
      const event = Object.assign(new Event('command', { cancelable: true }), { command, source: null })
      if (dialog.dispatchEvent(event)) {
        if (command === 'show-modal') dialog.showModal()
        else dialog.close()
      }
      await app!.flush()
    }

    it('opens and closes together with the state of the application', async () => {
      app = await mount({ kind, id: 'review', accept: true })
      await app.flush()
      const dialog = app.container.querySelector('dialog')!
      expect(dialog.id).toBe('review')
      expect(app.isOpen()).toBe(false)

      await press(dialog, 'show-modal')
      expect([dialog.open, app.isOpen()]).toEqual([true, true])
      await press(dialog, 'close')
      expect([dialog.open, app.isOpen()]).toEqual([false, false])
      await press(dialog, 'show-modal')
      expect([dialog.open, app.isOpen()]).toEqual([true, true])
    })

    it.runIf(canRefuse)('stays closed when the application refuses', async () => {
      app = await mount({ kind, id: 'review', accept: false })
      await app.flush()
      const dialog = app.container.querySelector('dialog')!
      await press(dialog, 'show-modal')
      expect([dialog.open, app.isOpen()]).toEqual([false, false])
    })
  })
}
