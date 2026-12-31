import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TransferListOptions, TransferListSide } from '../src/transfer-list.js'

export interface TransferListContractProps extends Omit<TransferListOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string[]) => void
}

export interface TransferListHarness {
  /** Replace all component props on the mounted instance. */
  update(props: TransferListContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const items = [
  { value: 'anna', label: 'Anna', description: 'Group 1' },
  { value: 'bohdan', label: 'Bohdan', description: 'Group 2' },
  { value: 'clara', label: 'Clara', description: 'Group 1', disabled: true },
  { value: 'diana', label: 'Diana', description: 'Group 1' },
  { value: 'emil', label: 'Emil' },
]

/** Mount TransferList inside a native form in `host`. Web Components have no controlled mode. */
export function transferListContract(
  name: string,
  mount: (host: HTMLElement, props: TransferListContractProps) => TransferListHarness | Promise<TransferListHarness>,
  { controlled = true } = {},
) {
  describe(`${name} TransferList`, () => {
    let host: HTMLElement
    let app: TransferListHarness | undefined
    // Announcements, form resets, and focus checks run after the event that caused them.
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(100)
      await app!.flush()
    }
    const start = async (props: Partial<TransferListContractProps> = {}) => {
      app = await mount(host, { items, name: 'students', ...props })
      await settle()
      return app
    }
    const form = () => host.querySelector('form')!
    const root = () => host.querySelector<HTMLElement>('.transfer-list')!
    const part = <T extends HTMLElement = HTMLElement>(side: TransferListSide, value: string) =>
      host.querySelector<T>(`[data-side="${side}"] .transfer-list-${value}`)!
    const options = (side: TransferListSide) => [...part(side, 'items').querySelectorAll<HTMLElement>('[role="option"]')]
    const values = (side: TransferListSide) => options(side).map(option => option.dataset.value)
    const selected = (side: TransferListSide) =>
      options(side).filter(option => option.getAttribute('aria-selected') === 'true').map(option => option.dataset.value)
    const active = (side: TransferListSide) =>
      document.getElementById(part(side, 'items').getAttribute('aria-activedescendant') ?? '')?.dataset.value
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`[data-transfer-action="${action}"]`)!
    const box = (side: TransferListSide) => part<HTMLInputElement>(side, 'select-all-input')
    const submitted = () => new FormData(form()).getAll('students')
    const announced = () => document.querySelector('[data-um-announcer="polite"]')?.textContent
    const text = (element: Element, attribute: string) =>
      element.getAttribute(attribute)?.split(' ').map(id => document.getElementById(id)?.textContent?.trim()).join(' ')
    const click = async (element: HTMLElement, init: MouseEventInit = {}) => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
      await settle()
    }
    const pick = (side: TransferListSide, value: string, init?: MouseEventInit) =>
      click(options(side).find(option => option.dataset.value === value)!, init)
    const press = async (side: TransferListSide, key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      part(side, 'items').focus()
      part(side, 'items').dispatchEvent(event)
      await settle()
      return event
    }
    const search = async (side: TransferListSide, value: string) => {
      const input = part<HTMLInputElement>(side, 'search')
      input.focus()
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('renders two named lists with counts, states, and submitted values', async () => {
      await start({ label: 'Students', description: 'Who takes part', defaultValue: ['emil', 'anna'], required: true, reorderable: true })
      expect([root().getAttribute('role'), text(root(), 'aria-labelledby'), text(root(), 'aria-describedby')])
        .toEqual(['group', 'Students', 'Who takes part'])
      expect([values('available'), values('chosen')]).toEqual([['bohdan', 'clara', 'diana'], ['emil', 'anna']])
      const list = part('available', 'items')
      expect([list.getAttribute('role'), list.getAttribute('aria-multiselectable'), list.tabIndex]).toEqual(['listbox', 'true', 0])
      expect([text(list, 'aria-labelledby'), text(list, 'aria-describedby')]).toEqual(['Available', '3 items'])
      expect(part('chosen', 'items').getAttribute('aria-required')).toBe('true')
      expect(options('available').map(option => option.getAttribute('aria-disabled'))).toEqual([null, 'true', null])
      expect(options('available')[0]!.textContent?.replace(/\s+/g, ' ').trim()).toBe('Bohdan Group 2')
      expect(part('available', 'search').getAttribute('aria-label')).toBe('Search: Available')
      expect(box('chosen').getAttribute('aria-label')).toBe('Select all: Chosen')
      expect(['add', 'remove', 'up', 'down'].map(action => [button(action).type, button(action).getAttribute('aria-label'), button(action).getAttribute('aria-disabled')]))
        .toEqual([['button', 'Move selected to Chosen', 'true'], ['button', 'Move selected to Available', 'true'], ['button', 'Move up', 'true'], ['button', 'Move down', 'true']])
      expect(submitted()).toEqual(['emil', 'anna'])
    })

    it('selects with the pointer and moves with a button, then keeps focus next to the gap and announces it', async () => {
      const calls: unknown[] = []
      await start({ onValueChange: value => calls.push([value, submitted()]) })
      await pick('available', 'bohdan')
      expect([selected('available'), part('available', 'count').textContent]).toEqual([['bohdan'], '1 of 5 selected'])
      expect(button('add').getAttribute('aria-disabled')).toBeNull()
      button('add').focus()
      await click(button('add'))
      expect([values('available'), values('chosen'), selected('chosen')]).toEqual([['anna', 'clara', 'diana', 'emil'], ['bohdan'], []])
      // Native form values are ready before the callback runs.
      expect(calls).toEqual([[['bohdan'], ['bohdan']]])
      expect([document.activeElement, active('available')]).toEqual([part('available', 'items'), 'clara'])
      expect(announced()).toBe('Bohdan moved to Chosen.')
      await pick('available', 'anna')
      await pick('available', 'emil', { shiftKey: true })
      expect(selected('available')).toEqual(['anna', 'diana', 'emil'])
      await click(button('add'))
      expect(announced()).toBe('3 items moved to Chosen.')
      expect(submitted()).toEqual(['bohdan', 'anna', 'diana', 'emil'])
    })

    it('selects all only among the items the search shows', async () => {
      await start()
      await pick('available', 'emil')
      await search('available', 'group 1')
      expect([values('available'), announced()]).toEqual([['anna', 'clara', 'diana'], '3 matches'])
      expect(box('available').getAttribute('aria-label')).toBe('Select all shown: Available')
      box('available').click()
      await settle()
      expect([selected('available'), box('available').checked]).toEqual([['anna', 'diana'], true])
      expect(part('available', 'count').textContent).toBe('3 of 5 selected, 1 not shown')
      box('available').click()
      await settle()
      expect([selected('available'), box('available').checked]).toEqual([[], false])
      await search('available', '')
      expect([selected('available'), box('available').checked, box('available').indeterminate]).toEqual([['emil'], false, true])
    })

    it('moves focus to the other list when no shown item is left', async () => {
      await start()
      await search('available', 'emil')
      await press('available', 'Enter')
      expect([values('available'), values('chosen')]).toEqual([[], ['emil']])
      expect(part('available', 'empty').textContent).toBe('No matches')
      expect([document.activeElement, active('chosen')]).toEqual([part('chosen', 'items'), 'emil'])
      expect(part<HTMLInputElement>('available', 'search').value).toBe('emil')
    })

    it('works from the keyboard with one tab stop for each list', async () => {
      const onValueChange = vi.fn()
      await start({ onValueChange })
      expect(active('available')).toBe('anna')
      expect((await press('available', 'ArrowDown')).defaultPrevented).toBe(true)
      await press('available', ' ')
      await press('available', 'ArrowDown')
      await press('available', ' ')
      expect([active('available'), selected('available')]).toEqual(['clara', ['bohdan']])
      await press('available', 'ArrowDown', { shiftKey: true })
      expect(selected('available')).toEqual(['bohdan', 'diana'])
      await press('available', 'Enter')
      expect(onValueChange).toHaveBeenLastCalledWith(['bohdan', 'diana'])
      expect([document.activeElement, active('available')]).toEqual([part('available', 'items'), 'clara'])
      await press('available', 'e')
      expect(active('available')).toBe('emil')
      await press('available', 'a', { ctrlKey: true })
      expect(selected('available')).toEqual(['anna', 'emil'])
      await press('chosen', 'End')
      await press('chosen', 'Enter')
      expect(onValueChange).toHaveBeenLastCalledWith(['bohdan'])
      expect((await press('available', 'Tab')).defaultPrevented).toBe(false)
    })

    it('selects a range with Shift+Space from the last selected item', async () => {
      await start()
      await press('available', ' ')
      await press('available', 'End')
      await press('available', ' ', { shiftKey: true })
      expect(selected('available')).toEqual(['anna', 'bohdan', 'diana', 'emil'])
    })

    it('selects all with a Cyrillic keyboard layout', async () => {
      await start()
      expect((await press('available', 'ф', { ctrlKey: true, code: 'KeyA' })).defaultPrevented).toBe(true)
      expect(selected('available')).toEqual(['anna', 'bohdan', 'diana', 'emil'])
    })

    it('shows the required message after leaving the field, not after pressing inside it', async () => {
      await start({ required: true })
      // The live region must exist before its text does.
      expect(host.querySelector<HTMLElement>('.transfer-list-error')!.hidden).toBe(false)
      part('available', 'items').focus()
      part('available', 'title').dispatchEvent(new Event('pointerdown', { bubbles: true }))
      part('available', 'items').blur()
      await settle()
      expect(root().dataset.invalid).toBeUndefined()
      document.dispatchEvent(new Event('pointerup'))
      part('available', 'items').focus()
      part('available', 'items').blur()
      await settle()
      expect(root().dataset.invalid).toBe('true')
    })

    it('reorders the chosen items with buttons and keys, and keeps the focus', async () => {
      await start({ defaultValue: ['anna', 'bohdan', 'diana'], reorderable: true })
      await pick('chosen', 'diana')
      button('up').focus()
      await click(button('up'))
      expect([values('chosen'), submitted()]).toEqual([['anna', 'diana', 'bohdan'], ['anna', 'diana', 'bohdan']])
      expect([document.activeElement, announced()]).toEqual([button('up'), 'Diana moved to position 2 of 3.'])
      await click(button('up'))
      // The button at the edge stays focusable, so the focus is not lost.
      expect([button('up').getAttribute('aria-disabled'), button('up').disabled, document.activeElement]).toEqual(['true', false, button('up')])
      await press('chosen', 'ArrowDown', { altKey: true })
      expect([values('chosen'), selected('chosen'), active('chosen')]).toEqual([['anna', 'diana', 'bohdan'], ['diana'], 'diana'])
    })

    it('has no reorder controls unless they are enabled, and no search when it is turned off', async () => {
      await start({ defaultValue: ['anna', 'bohdan'], searchable: false })
      await press('chosen', 'ArrowDown', { altKey: true })
      expect([values('chosen'), button('up')]).toEqual([['anna', 'bohdan'], null])
      const field = part('available', 'search')
      expect(!field || field.hidden).toBe(true)
    })

    it('does not submit the form from the search and requires a choice', async () => {
      await start({ required: true })
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      part('available', 'search').dispatchEvent(enter)
      expect(enter.defaultPrevented).toBe(true)
      expect(root().dataset.invalid).toBeUndefined()
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect([root().dataset.invalid, host.querySelector('.transfer-list-error')!.textContent]).toEqual(['true', 'Choose at least one item.'])
      // The empty chosen list is hidden, so the control that takes the focus carries the error.
      expect([box('available').getAttribute('aria-invalid'), text(box('available'), 'aria-describedby')]).toEqual(['true', 'Choose at least one item.'])
      await press('available', 'Enter')
      expect([form().checkValidity(), root().dataset.invalid, box('available').getAttribute('aria-invalid')]).toEqual([true, undefined, null])
    })

    it('uses ARIA validation in a novalidate form', async () => {
      await start({ required: true })
      form().noValidate = true
      await settle()
      expect([form().checkValidity(), text(root(), 'aria-describedby')]).toEqual([true, 'Choose at least one item.'])
    })

    it('restores the default on reset without a change callback and respects a cancelled reset', async () => {
      const onValueChange = vi.fn()
      await start({ defaultValue: ['emil'], onValueChange })
      await press('available', 'Enter')
      await search('available', 'bo')
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([submitted(), values('available')]).toEqual([['emil', 'anna'], ['bohdan']])
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([submitted(), values('available'), part<HTMLInputElement>('available', 'search').value])
        .toEqual([['emil'], ['anna', 'bohdan', 'clara', 'diana'], ''])
      expect(onValueChange).toHaveBeenCalledOnce()
    })

    it('excludes a disabled field and lets a read-only one be browsed and submitted', async () => {
      const field = { items, name: 'students', defaultValue: ['anna'] }
      const picker = await start({ ...field, disabled: true })
      expect([submitted(), part('available', 'items').tabIndex, box('available').disabled, button('add').disabled]).toEqual([[], -1, true, true])
      await pick('available', 'bohdan')
      expect(selected('available')).toEqual([])
      await picker.update({ ...field, readOnly: true })
      await settle()
      expect([submitted(), part('available', 'items').getAttribute('aria-readonly'), button('add').disabled]).toEqual([['anna'], 'true', true])
      await press('available', 'ArrowDown')
      await press('available', ' ')
      await press('available', 'Enter')
      expect([active('available'), selected('available'), submitted()]).toEqual(['clara', [], ['anna']])
    })

    it('translates every built-in text and shows the application error', async () => {
      await start({
        errorMessage: 'Групу закрито',
        labels: { field: 'Студенти', available: 'Доступні', chosen: 'Вибрані', search: 'Пошук', move: to => `До списку «${to}»`, moved: (_, to, item) => `${item} → ${to}` },
      })
      expect([root().getAttribute('aria-label'), text(root(), 'aria-describedby')]).toEqual(['Студенти', 'Групу закрито'])
      expect(part('chosen', 'search').getAttribute('aria-label')).toBe('Пошук: Вибрані')
      expect(button('add').getAttribute('aria-label')).toBe('До списку «Вибрані»')
      await press('available', 'Enter')
      expect(announced()).toBe('Anna → Вибрані')
    })

    it.runIf(controlled)('waits for the owner before moving focus or announcing', async () => {
      const onValueChange = vi.fn()
      const props = { items, name: 'students', value: ['emil'], onValueChange }
      const picker = await start(props)
      await pick('available', 'anna')
      button('add').focus()
      await click(button('add'))
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['emil', 'anna'])
      expect([submitted(), selected('available'), document.activeElement]).toEqual([['emil'], ['anna'], button('add')])
      expect(announced()).toBeFalsy()
      await picker.update({ ...props, value: ['emil', 'anna'] })
      await settle()
      expect([submitted(), document.activeElement, announced()])
        .toEqual([['emil', 'anna'], part('available', 'items'), 'Anna moved to Chosen.'])
    })

    it.runIf(controlled)('does not lose focus when a late answer empties the focused list', async () => {
      const props = { items: items.slice(0, 2), name: 'students', value: ['bohdan'] }
      const picker = await start(props)
      await press('available', 'Enter')
      await press('available', 'ArrowDown')
      await picker.update({ ...props, value: ['anna', 'bohdan'] })
      await settle()
      expect([document.activeElement, announced()]).toEqual([part('chosen', 'items'), 'Anna moved to Chosen.'])
    })

    it('announces the last number of matches after quick typing, and a move without waiting', async () => {
      await start()
      await search('available', 'group')
      await vi.advanceTimersByTimeAsync(100)
      const first = announced()
      expect(first).toMatch(/matches/)
      await search('available', 'group 1')
      await search('available', 'anna')
      await vi.advanceTimersByTimeAsync(500)
      expect(announced()).toBe('')
      await vi.advanceTimersByTimeAsync(600)
      expect(announced()).toBe('1 match')
      await search('available', '')
      await pick('available', 'bohdan')
      await click(button('add'))
      await vi.advanceTimersByTimeAsync(100)
      expect(announced()).toBe('Bohdan moved to Chosen.')
    })
  })
}
