import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Modal, ModalBody, ModalFooter, ModalHeader } from '../src/modal.js'
import { AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeading } from '../src/alert-dialog.js'
import { Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '../src/drawer.js'
import type { DialogCloseDetails } from '@umstack/core'

const prototype = HTMLDialogElement.prototype
const originalShowModal = Object.getOwnPropertyDescriptor(prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(prototype, 'close')
const disposers: Array<() => void> = []

beforeEach(() => {
  Object.defineProperty(prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true
    },
  })
  Object.defineProperty(prototype, 'close', {
    configurable: true,
    value(this: HTMLDialogElement, returnValue = this.returnValue) {
      this.open = false
      this.returnValue = returnValue
      queueMicrotask(() => this.dispatchEvent(new Event('close')))
    },
  })
})

afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) dispose()
  if (originalShowModal) Object.defineProperty(prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(prototype, 'showModal')
  if (originalClose) Object.defineProperty(prototype, 'close', originalClose)
  else Reflect.deleteProperty(prototype, 'close')
  document.body.replaceChildren()
})

async function settle() {
  flush()
  await Promise.resolve()
  flush()
}

function dispatchCancel(dialog: HTMLDialogElement) {
  const event = new Event('cancel', { cancelable: true })
  dialog.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
}

function clickBackdrop(dialog: HTMLDialogElement) {
  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
    x: 100,
    y: 100,
    left: 100,
    top: 100,
    right: 400,
    bottom: 300,
    width: 300,
    height: 200,
    toJSON: () => ({}),
  })
  dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }))
  dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10 }))
}

type VariantKind = 'modal' | 'drawer' | 'alert-dialog'

const variants: Array<{ kind: VariantKind }> = [
  { kind: 'modal' },
  { kind: 'drawer' },
  { kind: 'alert-dialog' },
]

async function mountVariant(
  kind: VariantKind,
  opts: {
    initialOpen?: boolean
    noDismiss?: boolean
    noKeyboardDismiss?: boolean
    restoreFocus?: boolean
  } = {},
) {
  const container = document.createElement('div')
  document.body.append(container)
  const [open, setOpen] = createSignal(opts.initialOpen ?? true)
  const [noDismiss, setNoDismiss] = createSignal(opts.noDismiss ?? false)
  const [noKeyboardDismiss, setNoKeyboardDismiss] = createSignal(opts.noKeyboardDismiss ?? false)
  let accept = false
  const calls: Array<{ open: boolean; details: DialogCloseDetails }> = []
  const onOpenChange = vi.fn((next: boolean, details: DialogCloseDetails) => {
    calls.push({ open: next, details })
    if (accept) setOpen(next)
  })
  const onDrawerClose = vi.fn()

  const dispose = render(() => (
    <div>
      <button id="opener" type="button" onClick={() => setOpen(true)}>Open</button>
      {kind === 'modal' && (
        <Modal
          open={open()}
          noDismiss={noDismiss()}
          noKeyboardDismiss={noKeyboardDismiss()}
          initialFocus="#confirm"
          restoreFocus={opts.restoreFocus}
          onOpenChange={onOpenChange}
        >
          <ModalHeader id="dialog-title">Confirm modal</ModalHeader>
          <ModalBody>Are you sure?</ModalBody>
          <ModalFooter>
            <button id="confirm" type="button">Confirm</button>
          </ModalFooter>
        </Modal>
      )}
      {kind === 'drawer' && (
        <Drawer
          open={open()}
          placement="right"
          noDismiss={noDismiss()}
          initialFocus="#confirm"
          restoreFocus={opts.restoreFocus}
          onOpenChange={onOpenChange}
          onClose={onDrawerClose}
        >
          <DrawerHeader id="dialog-title">Drawer title</DrawerHeader>
          <DrawerBody>Drawer content</DrawerBody>
          <DrawerFooter>
            <button id="confirm" type="button">Confirm</button>
          </DrawerFooter>
        </Drawer>
      )}
      {kind === 'alert-dialog' && (
        <AlertDialog
          open={open()}
          noDismiss={noDismiss()}
          noKeyboardDismiss={noKeyboardDismiss()}
          initialFocus="#confirm"
          restoreFocus={opts.restoreFocus}
          onOpenChange={onOpenChange}
        >
          <AlertDialogHeading id="dialog-title">Delete item</AlertDialogHeading>
          <AlertDialogBody>This cannot be undone.</AlertDialogBody>
          <AlertDialogFooter>
            <button id="confirm" type="button">Delete</button>
          </AlertDialogFooter>
        </AlertDialog>
      )}
    </div>
  ), container)
  disposers.push(dispose)
  await settle()

  return {
    container,
    dialog: container.querySelector<HTMLDialogElement>('dialog')!,
    opener: container.querySelector<HTMLButtonElement>('#opener')!,
    confirmBtn: container.querySelector<HTMLButtonElement>('#confirm')!,
    open,
    setOpen,
    setNoDismiss,
    setNoKeyboardDismiss,
    setAccept(value: boolean) { accept = value },
    calls,
    onOpenChange,
    onDrawerClose,
    dispose() {
      const idx = disposers.indexOf(dispose)
      if (idx >= 0) disposers.splice(idx, 1)
      dispose()
    },
  }
}

describe.each(variants)('Solid $kind dialog', ({ kind }) => {
  it('opens with ARIA wiring and initial focus, rejects controlled Escape/backdrop close, and closes once accepted', async () => {
    const view = await mountVariant(kind)
    expect(view.dialog.open).toBe(true)
    expect(view.dialog.getAttribute('aria-modal')).toBe('true')
    expect(view.dialog.getAttribute('aria-labelledby')).toBe('dialog-title')
    expect(view.dialog.getAttribute('aria-describedby')).toBeTruthy()
    expect(document.activeElement).toBe(view.confirmBtn)
    if (kind === 'alert-dialog') {
      expect(view.dialog.getAttribute('role')).toBe('alertdialog')
    }

    // Controlled Escape rejection keeps dialog open
    dispatchCancel(view.dialog)
    await settle()
    expect(view.onOpenChange).toHaveBeenCalledTimes(1)
    expect(view.calls[0]).toEqual({ open: false, details: { reason: 'escape', returnValue: '' } })
    expect(view.dialog.open).toBe(true)

    // Controlled backdrop click rejection keeps dialog open
    clickBackdrop(view.dialog)
    await settle()
    expect(view.onOpenChange).toHaveBeenCalledTimes(2)
    expect(view.calls[1]).toEqual({ open: false, details: { reason: 'backdrop', returnValue: '' } })
    expect(view.dialog.open).toBe(true)

    // Accepting close actually closes the dialog
    view.setAccept(true)
    dispatchCancel(view.dialog)
    await settle()
    expect(view.dialog.open).toBe(false)
    expect(view.onOpenChange).toHaveBeenCalledTimes(3)
    if (kind === 'drawer') {
      expect(view.onDrawerClose).toHaveBeenCalledTimes(3)
    }
  })

  it('respects noDismiss and noKeyboardDismiss guards', async () => {
    const view = await mountVariant(kind, { noDismiss: true })

    // Backdrop click is ignored when noDismiss is true
    clickBackdrop(view.dialog)
    await settle()
    expect(view.onOpenChange).not.toHaveBeenCalled()
    expect(view.dialog.open).toBe(true)

    // Drawer ties Escape dismissal to noDismiss; Modal & AlertDialog use noKeyboardDismiss
    dispatchCancel(view.dialog)
    await settle()
    if (kind === 'drawer') {
      expect(view.onOpenChange).not.toHaveBeenCalled()
    } else {
      expect(view.onOpenChange).toHaveBeenCalledTimes(1)
      view.onOpenChange.mockClear()
      view.setNoKeyboardDismiss(true)
      await settle()
      dispatchCancel(view.dialog)
      await settle()
      expect(view.onOpenChange).not.toHaveBeenCalled()
    }
    expect(view.dialog.open).toBe(true)
  })

  it('restores focus to the previously focused trigger on close and cleans up listeners on unmount', async () => {
    const view = await mountVariant(kind, { initialOpen: false, restoreFocus: true })
    expect(view.dialog.open).toBe(false)

    view.opener.focus()
    expect(document.activeElement).toBe(view.opener)

    view.setOpen(true)
    await settle()
    expect(view.dialog.open).toBe(true)
    expect(document.activeElement).toBe(view.confirmBtn)

    view.setOpen(false)
    await settle()
    expect(view.dialog.open).toBe(false)
    expect(document.activeElement).toBe(view.opener)

    // Reopen and unmount cleanly without firing close callbacks
    view.setOpen(true)
    await settle()
    view.onOpenChange.mockClear()
    view.dispose()
    await settle()
    expect(view.dialog.isConnected).toBe(false)
    expect(view.dialog.open).toBe(false)
    expect(view.onOpenChange).not.toHaveBeenCalled()
  })
})
