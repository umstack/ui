import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pressEscape, stubNativeDialog, type NativeDialogStub } from './support/native-dialog.js'
import { createOverlayQueue } from '../overlay-queue.js'
import { ShortcutSheetController, type ShortcutSheetOptions } from '../shortcut-sheet.js'

let native: NativeDialogStub
let controller: ShortcutSheetController

beforeEach(() => { native = stubNativeDialog() })
afterEach(() => {
  controller.disconnect()
  document.body.replaceChildren()
  native.restore()
})

const groups = [
  { title: 'Навігація', items: [{ keys: 'mod+k', label: 'Палітра команд' }, { keys: '?', label: 'Гарячі клавіші' }] },
  { title: 'Editing', items: [{ keys: 'mod+s', label: 'Save document' }] },
]

function mount(initial: Partial<ShortcutSheetOptions> = {}) {
  document.body.innerHTML = '<input id="field"><button id="opener">Open</button><div id="root"></div>'
  const root = document.querySelector<HTMLElement>('#root')!
  let options: ShortcutSheetOptions = { groups, ...initial }
  controller = new ShortcutSheetController(root, () => options)
  controller.connect()
  const input = root.querySelector<HTMLInputElement>('.shortcut-sheet-input')!
  return {
    dialog: root.querySelector('dialog')!, input,
    rows: () => [...root.querySelectorAll('.shortcut-sheet-label')].map(node => node.textContent),
    status: () => root.querySelector('.shortcut-sheet-status')!.textContent,
    search(text: string) { input.value = text; input.dispatchEvent(new Event('input', { bubbles: true })) },
    update(next: Partial<ShortcutSheetOptions> = {}) { options = { ...options, ...next }; controller.sync() },
  }
}

/** `code` is where the key is; a Ukrainian layout types "?" with Shift+7. */
function question(target: Element, code = 'Slash') {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: '?', code, shiftKey: true, bubbles: true, cancelable: true }))
}

describe('ShortcutSheetController', () => {
  it('opens with "?" on any keyboard layout, but not while someone types', () => {
    const { dialog, input } = mount()
    question(document.querySelector('#field')!)
    expect(dialog.open).toBe(false)
    const opener = document.querySelector<HTMLElement>('#opener')!
    opener.focus()
    question(opener, 'Digit7')
    expect(dialog.open).toBe(true)
    expect(document.activeElement).toBe(input)
    pressEscape()
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('asks a controlling owner to close when it is open', () => {
    const onOpenChange = vi.fn()
    const { update } = mount({ open: false, onOpenChange })
    update({ open: true })
    question(document.body)
    expect(onOpenChange.mock.calls).toEqual([[false]])
  })

  it('does not open over another dialog', () => {
    const { dialog } = mount()
    const other = document.createElement('dialog')
    document.body.append(other)
    other.showModal()
    other.setAttribute('aria-modal', 'true')
    question(other)
    expect(dialog.open).toBe(false)
  })

  it('filters, and says how many are left in the language of the application', () => {
    const { rows, status, search } = mount({ formatResults: count => `Знайдено: ${count}`, emptyContent: 'Нічого немає' })
    question(document.body)
    expect(rows()).toHaveLength(3)
    search('палітра')
    expect(rows()).toEqual(['Палітра команд'])
    expect(status()).toBe('Знайдено: 1')
    search('SAVE')
    expect(rows()).toEqual(['Save document'])
    search('щось')
    expect(status()).toBe('Нічого немає')
  })

  it('starts with an empty search each time, also after waiting in a queue', () => {
    const queue = createOverlayQueue()
    const { dialog, input, rows, search } = mount({ queue })
    question(document.body)
    search('save')
    pressEscape()
    queue.enqueue({ id: 'other' })
    question(document.body)
    expect(dialog.open).toBe(false)
    queue.release('other')
    expect(dialog.open).toBe(true)
    expect(input.value).toBe('')
    expect(rows()).toHaveLength(3)
  })

  it('leaves the list alone when the owner renders again with the same shortcuts', () => {
    const { dialog, update } = mount({ defaultOpen: true })
    const row = dialog.querySelector('.shortcut-sheet-row')
    update({ groups: structuredClone(groups) })
    expect(dialog.querySelector('.shortcut-sheet-row')).toBe(row)
  })
})
