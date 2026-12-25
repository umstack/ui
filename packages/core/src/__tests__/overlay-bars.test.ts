import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmPopoverController, type ConfirmPopoverOptions } from '../confirm-popover.js'
import { ConnectionBarController, type ConnectionBarOptions } from '../connection-bar.js'
import { SelectionBarController, type SelectionBarOptions } from '../selection-bar.js'
import { UnsavedChangesBarController, type UnsavedChangesBarOptions } from '../unsaved-changes-bar.js'

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const fn of cleanups.splice(0)) fn()
  vi.useRealTimers()
  document.body.replaceChildren()
})

describe('ConfirmPopoverController (594)', () => {
  it('opens next to trigger, focuses Cancel first, supports async confirm, Escape cancel, and restores focus', async () => {
    const root = document.createElement('div')
    root.className = 'confirm-popover-root'
    root.innerHTML = '<span class="confirm-popover-trigger"><button id="del" type="button">Delete</button></span>'
    document.body.append(root)

    let resolveConfirm!: () => void
    const onConfirm = vi.fn(() => new Promise<void>(r => { resolveConfirm = r }))
    const onCancel = vi.fn()
    const opts: ConfirmPopoverOptions = {
      title: 'Видалити запис?',
      description: 'Цю дію неможливо скасувати.',
      confirmLabel: 'Видалити',
      cancelLabel: 'Скасувати',
      onConfirm,
      onCancel,
    }
    const controller = new ConfirmPopoverController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const trigger = root.querySelector<HTMLButtonElement>('#del')!
    const panel = root.querySelector<HTMLElement>('.confirm-popover')!
    const cancelBtn = root.querySelector<HTMLButtonElement>('.confirm-popover-cancel')!
    const confirmBtn = root.querySelector<HTMLButtonElement>('.confirm-popover-confirm')!

    expect(panel.hidden).toBe(true)
    trigger.focus()
    trigger.click()
    expect(panel.hidden).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(cancelBtn)

    // Escape closes and calls onCancel + restores focus to trigger
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(panel.hidden).toBe(true)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(trigger)

    // Reopen and confirm asynchronously
    trigger.click()
    confirmBtn.click()
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(confirmBtn.disabled).toBe(true)
    expect(panel.hidden).toBe(false)

    resolveConfirm()
    await Promise.resolve()
    await Promise.resolve()
    expect(panel.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })
})

describe('SelectionBarController (591)', () => {
  it('shows when count > 0, runs actions, selects all, and clears on Escape or button click', () => {
    const root = document.createElement('div')
    root.className = 'selection-bar'
    document.body.append(root)

    const onAction = vi.fn()
    const onClear = vi.fn()
    const onSelectAll = vi.fn()
    let opts: SelectionBarOptions = {
      count: 0,
      total: 10,
      actions: [
        { id: 'archive', label: 'Архівувати' },
        { id: 'delete', label: 'Видалити', color: 'danger' },
      ],
      onAction,
      onClear,
      onSelectAll,
    }
    const controller = new SelectionBarController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    expect(root.hidden).toBe(true)

    opts = { ...opts, count: 3 }
    controller.sync()
    expect(root.hidden).toBe(false)
    expect(root.querySelector('.selection-bar-label')!.textContent).toBe('3 of 10 selected')

    root.querySelector<HTMLButtonElement>('[data-selection-action="delete"]')!.click()
    expect(onAction).toHaveBeenCalledWith('delete', expect.objectContaining({ id: 'delete' }))

    root.querySelector<HTMLButtonElement>('.selection-bar-select-all')!.click()
    expect(onSelectAll).toHaveBeenCalledOnce()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(onClear).toHaveBeenCalledOnce()
  })
})

describe('UnsavedChangesBarController (592)', () => {
  it('shows when dirty, locks buttons during async save, displays error alerts, and supports discard', async () => {
    const root = document.createElement('div')
    root.className = 'unsaved-changes-bar'
    document.body.append(root)

    let resolveSave!: () => void
    const onSave = vi.fn(() => new Promise<void>(r => { resolveSave = r }))
    const onDiscard = vi.fn()
    let opts: UnsavedChangesBarOptions = {
      dirty: false,
      message: 'У вас є незбережені зміни',
      saveLabel: 'Зберегти',
      savingLabel: 'Збереження…',
      discardLabel: 'Скасувати',
      onSave,
      onDiscard,
    }
    const controller = new UnsavedChangesBarController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    expect(root.hidden).toBe(true)

    opts = { ...opts, dirty: true, error: 'Network error' }
    controller.sync()
    expect(root.hidden).toBe(false)
    expect(root.querySelector('[role="alert"]')!.textContent).toBe('Network error')

    const saveBtn = root.querySelector<HTMLButtonElement>('.unsaved-changes-save')!
    const discardBtn = root.querySelector<HTMLButtonElement>('.unsaved-changes-discard')!

    discardBtn.click()
    expect(onDiscard).toHaveBeenCalledOnce()

    saveBtn.click()
    expect(saveBtn.disabled).toBe(true)
    expect(discardBtn.disabled).toBe(true)
    expect(saveBtn.textContent).toBe('Збереження…')

    resolveSave()
    await Promise.resolve()
    await Promise.resolve()
    expect(saveBtn.disabled).toBe(false)
    expect(saveBtn.textContent).toBe('Зберегти')
  })
})

describe('ConnectionBarController (604)', () => {
  it('shows offline alert, transitions to Back online status, and auto-dismisses after onlineDuration', () => {
    vi.useFakeTimers()
    const root = document.createElement('div')
    root.className = 'connection-bar'
    document.body.append(root)

    const onRetry = vi.fn()
    const onStatusChange = vi.fn()
    let opts: ConnectionBarOptions = {
      onlineDuration: 2500,
      offlineMessage: 'Немає зʼєднання',
      onlineMessage: 'Зʼєднання відновлено',
      onRetry,
      onStatusChange,
    }
    const controller = new ConnectionBarController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    expect(root.hidden).toBe(true)

    window.dispatchEvent(new Event('offline'))
    expect(root.hidden).toBe(false)
    expect(root.dataset.status).toBe('offline')
    expect(root.getAttribute('role')).toBe('alert')
    expect(root.querySelector('.connection-bar-message')!.textContent).toBe('Немає зʼєднання')
    expect(onStatusChange).toHaveBeenCalledWith('offline')

    root.querySelector<HTMLButtonElement>('.connection-bar-retry')!.click()
    expect(onRetry).toHaveBeenCalledOnce()

    window.dispatchEvent(new Event('online'))
    expect(root.hidden).toBe(false)
    expect(root.dataset.status).toBe('online')
    expect(root.getAttribute('role')).toBe('status')
    expect(root.querySelector('.connection-bar-message')!.textContent).toBe('Зʼєднання відновлено')

    vi.advanceTimersByTime(2500)
    expect(root.hidden).toBe(true)
  })
})
