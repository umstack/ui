import { afterEach, describe, expect, it, vi } from 'vitest'
import { deferred } from './support/deferred.js'
import { pressEscape } from './support/native-dialog.js'
import { ConfirmPopoverController, type ConfirmPopoverOptions } from '../confirm-popover.js'

let controller: ConfirmPopoverController

afterEach(() => {
  controller.disconnect()
  document.body.replaceChildren()
})

function mount(initial: ConfirmPopoverOptions = {}) {
  document.body.innerHTML = '<div class="confirm-popover-root"><span class="confirm-popover-trigger"><button id="delete">Delete</button></span></div><input id="page">'
  const root = document.querySelector<HTMLElement>('.confirm-popover-root')!
  let options = initial
  controller = new ConfirmPopoverController(root, () => options)
  controller.connect()
  const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
  return {
    trigger: find<HTMLButtonElement>('#delete'),
    panel: find('.confirm-popover'),
    cancel: find<HTMLButtonElement>('.confirm-popover-cancel'),
    confirm: find<HTMLButtonElement>('.confirm-popover-confirm'),
    error: find('.confirm-popover-error'),
    page: find<HTMLInputElement>('#page'),
    update(next: ConfirmPopoverOptions) { options = { ...options, ...next }; controller.sync() },
  }
}

describe('ConfirmPopoverController', () => {
  it('focuses the safe button and gives focus back on Escape', () => {
    const onCancel = vi.fn()
    const { trigger, panel, cancel } = mount({ onCancel })
    trigger.focus()
    trigger.click()
    expect(panel.hidden).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(cancel)

    pressEscape({ isComposing: true })
    expect(panel.hidden).toBe(false)
    pressEscape()
    expect(panel.hidden).toBe(true)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(trigger)
  })

  it('gives focus to the trigger when the browser did not focus it on click, like Safari', () => {
    const { trigger, cancel } = mount()
    trigger.click()
    cancel.click()
    expect(document.activeElement).toBe(trigger)
  })

  it('keeps Tab between its two buttons', () => {
    const { trigger, cancel, confirm } = mount()
    trigger.click()
    const tab = (shiftKey = false) => {
      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
      document.activeElement!.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(tab()).toBe(false)
    expect(tab(true)).toBe(true)
    expect(document.activeElement).toBe(confirm)
    expect(tab()).toBe(true)
    expect(document.activeElement).toBe(cancel)
  })

  it('runs a slow action once, keeps focus, and cannot be closed meanwhile', async () => {
    const action = deferred()
    const onConfirm = vi.fn(() => action.promise)
    const { trigger, panel, confirm } = mount({ onConfirm })
    trigger.focus()
    trigger.click()
    confirm.focus()
    confirm.click()
    confirm.click()
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(confirm.disabled).toBe(false)
    expect(confirm.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(confirm)

    pressEscape()
    trigger.click()
    expect(panel.hidden).toBe(false)

    await action.resolve()
    expect(panel.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })

  it('stays open with a message when the action fails, and forgets the message on the next opening', async () => {
    const action = deferred()
    const { trigger, panel, cancel, confirm, error } = mount({ onConfirm: () => action.promise, failedLabel: 'Не вдалося видалити' })
    trigger.click()
    expect(error.hidden).toBe(true)
    confirm.click()
    await action.reject()
    expect(panel.hidden).toBe(false)
    expect(error.getAttribute('role')).toBe('alert')
    expect(error.textContent).toBe('Не вдалося видалити')
    expect(confirm.getAttribute('aria-disabled')).toBe('false')

    cancel.click()
    trigger.click()
    expect(error.hidden).toBe(true)
  })

  it('ignores an action that finishes after the component is gone', async () => {
    const action = deferred()
    const onOpenChange = vi.fn()
    const { trigger, confirm } = mount({ onConfirm: () => action.promise, onOpenChange })
    trigger.click()
    confirm.click()
    controller.disconnect()
    await action.resolve()
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })

  it('reports a press outside and a second press on the trigger as a cancel', () => {
    const onCancel = vi.fn()
    const { trigger, panel, page } = mount({ onCancel })
    trigger.click()
    for (const type of ['pointerdown', 'pointerup']) page.dispatchEvent(new PointerEvent(type, { bubbles: true }))
    expect(panel.hidden).toBe(true)
    trigger.click()
    trigger.click()
    expect(panel.hidden).toBe(true)
    expect(onCancel).toHaveBeenCalledTimes(2)
  })

  it('stays as the owner says when `open` is controlled', () => {
    const onOpenChange = vi.fn()
    const { trigger, panel, cancel, update } = mount({ open: false, onOpenChange })
    trigger.click()
    expect(panel.hidden).toBe(true)
    update({ open: true })
    cancel.click()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    expect(panel.hidden).toBe(false)
  })
})
