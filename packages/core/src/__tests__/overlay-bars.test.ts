import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred } from './support/deferred.js'
import { pressEscape } from './support/native-dialog.js'
import { ConnectionBarController, type ConnectionBarOptions } from '../connection-bar.js'
import { SelectionBarController, type SelectionBarOptions } from '../selection-bar.js'
import { UnsavedChangesBarController, type UnsavedChangesBarOptions } from '../unsaved-changes-bar.js'

interface BarController { connect: () => void; disconnect: () => void; sync: () => void }

const controllers: BarController[] = []

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.disconnect()
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function mount<T extends object>(create: (root: HTMLElement, read: () => T) => BarController, initial: T) {
  const page = document.createElement('input')
  const root = document.createElement('div')
  document.body.append(page, root)
  let options = initial
  const controller = create(root, () => options)
  controllers.push(controller)
  controller.connect()
  return {
    root, page, controller,
    find: <E extends HTMLElement = HTMLButtonElement>(selector: string) => root.querySelector<E>(selector)!,
    update(next: Partial<T> = {}) { options = { ...options, ...next }; controller.sync() },
  }
}

/** What a screen reader hears now. */
function spoken(politeness = 'polite') {
  vi.advanceTimersByTime(100)
  return document.querySelector(`[data-um-announcer="${politeness}"]`)?.textContent ?? ''
}

describe('SelectionBarController', () => {
  const actions = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', color: 'danger' as const }, { id: 'move', label: 'Move', disabled: true }]
  const selection = (options: Partial<SelectionBarOptions> = {}) =>
    mount<SelectionBarOptions>((root, read) => new SelectionBarController(root, read), { count: 0, total: 10, actions, ...options })

  it('appears with the selection and runs its actions', () => {
    const onAction = vi.fn()
    const onSelectAll = vi.fn()
    const { root, find, update } = selection({ onAction, onSelectAll })
    expect(root.hidden).toBe(true)
    update({ count: 3 })
    expect(root.hidden).toBe(false)
    expect(find('.selection-bar-label').textContent).toBe('3 of 10 selected')
    find('[data-selection-action="delete"]').click()
    find('[data-selection-action="move"]').click()
    expect(onAction.mock.calls).toEqual([['delete', actions[1]]])
    find('.selection-bar-select-all').click()
    expect(onSelectAll).toHaveBeenCalledOnce()
    update({ count: 10 })
    expect(find('.selection-bar-select-all').hidden).toBe(true)
  })

  it('announces a quick series of selections once, and stays silent when nothing changed', () => {
    const { update } = selection()
    for (const count of [1, 2, 3]) update({ count })
    expect(spoken()).toBe('3 of 10 selected')
    const region = document.querySelector('[data-um-announcer]')!
    region.textContent = ''
    update()
    expect(spoken()).toBe('')
  })

  it('keeps the focused button when the owner renders again or changes another action', () => {
    const { find, update } = selection({ count: 1 })
    find('[data-selection-action="delete"]').focus()
    const button = document.activeElement
    update({ count: 2, actions: actions.map(action => ({ ...action })) })
    expect(document.activeElement).toBe(button)
    update({ actions: [{ id: 'archive', label: 'Restore' }, actions[1]!] })
    expect(find('[data-selection-action="archive"]').textContent).toBe('Restore')
    expect((document.activeElement as HTMLElement).dataset.selectionAction).toBe('delete')
  })

  it('gives focus back to the page when it disappears', () => {
    const { root, page, find, update } = selection({ count: 1, onClear: () => update({ count: 0 }) })
    page.focus()
    find('.selection-bar-clear').focus()
    find('.selection-bar-clear').click()
    expect(root.hidden).toBe(true)
    expect(document.activeElement).toBe(page)
  })

  it('clears on Escape, but not while someone types or another overlay is open', () => {
    const onClear = vi.fn()
    const { page, find } = selection({ count: 1, onClear })
    page.focus()
    pressEscape()
    expect(onClear).not.toHaveBeenCalled()

    page.blur()
    const dialog = document.createElement('dialog')
    dialog.open = true
    dialog.setAttribute('aria-modal', 'true')
    document.body.append(dialog)
    pressEscape()
    expect(onClear).not.toHaveBeenCalled()
    dialog.remove()

    find('.selection-bar-clear').focus()
    pressEscape()
    expect(onClear).toHaveBeenCalledOnce()
  })
})

describe('UnsavedChangesBarController', () => {
  const unsaved = (options: Partial<UnsavedChangesBarOptions> = {}) =>
    mount<UnsavedChangesBarOptions>((root, read) => new UnsavedChangesBarController(root, read), { dirty: true, ...options })

  it('saves once, keeps focus while saving, and says when it is done', async () => {
    const save = deferred()
    const onSave = vi.fn(() => save.promise)
    const onDiscard = vi.fn()
    const { root, find, update } = unsaved({ onSave, onDiscard })
    expect(spoken()).toBe('You have unsaved changes')
    const button = find('.unsaved-changes-save')
    button.focus()
    button.click()
    button.click()
    find('.unsaved-changes-discard').click()
    expect(onSave).toHaveBeenCalledOnce()
    expect(onDiscard).not.toHaveBeenCalled()
    expect(button.textContent).toBe('Saving…')
    expect(document.activeElement).toBe(button)
    expect(spoken()).toBe('Saving…')

    await save.resolve()
    update({ dirty: false })
    expect(root.hidden).toBe(true)
    expect(spoken()).toBe('Changes saved')
  })

  it('shows its own message when saving fails, until the next attempt', async () => {
    const save = deferred()
    const { find, update } = unsaved({ onSave: () => save.promise })
    find('.unsaved-changes-save').click()
    await save.reject()
    const error = find('.unsaved-changes-error')
    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('Could not save. Try again.')
    update({ error: 'The name is already taken' })
    expect(error.textContent).toBe('The name is already taken')
    update({ error: undefined, onSave: () => deferred().promise })
    find('.unsaved-changes-save').click()
    expect(error.hidden).toBe(true)
  })

  it('announces unsaved changes once while the person keeps typing', () => {
    const { update } = unsaved()
    spoken()
    const region = document.querySelector('[data-um-announcer]')!
    region.textContent = ''
    update()
    update()
    expect(spoken()).toBe('')
  })
})

describe('ConnectionBarController', () => {
  const connection = (options: ConnectionBarOptions = {}) =>
    mount<ConnectionBarOptions>((root, read) => new ConnectionBarController(root, read), options)
  const goes = (state: 'online' | 'offline') => window.dispatchEvent(new Event(state))

  it('says nothing on an online start or during a short break', () => {
    const onStatusChange = vi.fn()
    const { root } = connection({ onStatusChange })
    expect(root.hidden).toBe(true)
    goes('offline')
    vi.advanceTimersByTime(900)
    goes('online')
    vi.advanceTimersByTime(5000)
    expect(root.hidden).toBe(true)
    expect(onStatusChange).not.toHaveBeenCalled()
  })

  it('reports a lost connection, then that it is back for a moment', () => {
    const onStatusChange = vi.fn()
    const { root, find } = connection({ onStatusChange, onlineDuration: 2500 })
    goes('offline')
    vi.advanceTimersByTime(1000)
    expect(root.hidden).toBe(false)
    expect(root.dataset.status).toBe('offline')
    expect(spoken('assertive')).toBe('No internet connection. Changes may not be saved.')
    goes('online')
    expect(find('.connection-bar-message').textContent).toBe('Back online')
    expect(spoken()).toBe('Back online')
    vi.advanceTimersByTime(2500)
    expect(root.hidden).toBe(true)
    expect(onStatusChange.mock.calls).toEqual([['offline'], ['online']])
  })

  it('shows a connection that is already lost at the start', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const { root } = connection({ offlineDelay: 0 })
    expect(root.dataset.status).toBe('offline')
    expect(root.hidden).toBe(false)
  })

  it('believes the check of the application more than the browser', async () => {
    const answers = [deferred<boolean>(), deferred<boolean>(), deferred<boolean>()]
    const checkConnection = vi.fn(() => answers[checkConnection.mock.calls.length - 1]!.promise)
    const { root, find } = connection({ checkConnection })
    goes('offline')
    vi.advanceTimersByTime(1000)
    await answers[0]!.resolve(true)
    expect(root.hidden).toBe(true)

    goes('offline')
    vi.advanceTimersByTime(1000)
    await answers[1]!.resolve(false)
    expect(root.dataset.status).toBe('offline')

    const retry = find('.connection-bar-retry')
    retry.focus()
    retry.click()
    retry.click()
    expect(root.dataset.status).toBe('reconnecting')
    expect(document.activeElement).toBe(retry)
    await answers[2]!.resolve(true)
    expect(checkConnection).toHaveBeenCalledTimes(3)
    expect(root.dataset.status).toBe('online')
    expect(document.activeElement).toBe(find('.connection-bar-dismiss'))
  })

  it('stays offline after a retry that did not help, and gives focus back when it closes', async () => {
    const retry = deferred()
    const { root, page, find } = connection({ onRetry: () => retry.promise, offlineDelay: 0 })
    goes('offline')
    page.focus()
    find('.connection-bar-retry').focus()
    find('.connection-bar-retry').click()
    expect(root.dataset.status).toBe('reconnecting')
    await retry.resolve()
    expect(root.dataset.status).toBe('offline')
    goes('online')
    find('.connection-bar-dismiss').click()
    expect(root.hidden).toBe(true)
    expect(document.activeElement).toBe(page)
  })

  it('follows a status that the owner controls, without repeating it', () => {
    const { root, update } = connection({ status: 'offline' })
    expect(root.hidden).toBe(false)
    spoken('assertive')
    document.querySelector('[data-um-announcer="assertive"]')!.textContent = ''
    update()
    expect(spoken('assertive')).toBe('')
    update({ status: 'online' })
    expect(root.dataset.status).toBe('online')
  })
})
