import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { stubNativeDialog, type NativeDialogStub } from '../src/__tests__/support/native-dialog.js'
import { createOverlayQueue, type OverlayQueue } from '../src/overlay-queue.js'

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
  /** Options to pass on to the component. Without them the dialog is an ordinary one. */
  extra?: { queue?: OverlayQueue; nonModal?: boolean }
}

/** `<button commandfor command>` must go through the open state of the application in every adapter. */
export function dialogCommandContract(
  name: string,
  mount: (options: DialogCommandOptions) => DialogCommandHarness | Promise<DialogCommandHarness>,
  { canRefuse = true }: { canRefuse?: boolean } = {},
) {
  describe.each(['modal', 'drawer', 'alert-dialog'] as const)(`${name} %s opened by a command button`, kind => {
    let native: NativeDialogStub
    let app: DialogCommandHarness | undefined

    beforeAll(() => { native = stubNativeDialog() })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
    })
    afterAll(() => native.restore())

    /** What a browser does for a pressed button: the event first, then its own action unless prevented. */
    async function press(dialog: HTMLDialogElement, command: 'show-modal' | 'close') {
      const event = Object.assign(new Event('command', { cancelable: true }), { command, source: null })
      if (dialog.dispatchEvent(event)) {
        if (command === 'show-modal') dialog.showModal()
        else dialog.close()
      }
      await app!.flush()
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

    it('waits in a queue after the button, and gives up its place', async () => {
      const queue = createOverlayQueue()
      queue.enqueue({ id: 'other' })
      app = await mount({ kind, id: 'review', accept: true, extra: { queue } })
      await app.flush()
      const dialog = app.container.querySelector('dialog')!
      await press(dialog, 'show-modal')
      expect([dialog.open, app.isOpen()]).toEqual([false, true])
      await press(dialog, 'close')
      expect([dialog.open, app.isOpen()]).toEqual([false, false])

      await press(dialog, 'show-modal')
      queue.release('other')
      await app.flush()
      expect([dialog.open, app.isOpen()]).toEqual([true, true])
      await press(dialog, 'close')
      expect([dialog.open, app.isOpen()]).toEqual([false, false])
      expect(queue.getSnapshot().active).toBeUndefined()
    })

    it.runIf(kind !== 'alert-dialog')('opens without blocking the page when it is not modal', async () => {
      app = await mount({ kind, id: 'review', accept: true, extra: { nonModal: true } })
      await app.flush()
      const dialog = app.container.querySelector('dialog')!
      await press(dialog, 'show-modal')
      expect([dialog.open, app.isOpen()]).toEqual([true, true])
      expect(native.modals).toEqual([])
      await press(dialog, 'close')
      expect([dialog.open, app.isOpen()]).toEqual([false, false])
    })
  })
}
