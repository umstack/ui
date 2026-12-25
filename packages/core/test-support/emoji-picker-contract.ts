import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EmojiPickerOptions, EmojiSkinTone } from '../src/emoji-picker.js'
import { mockPopover } from './popover.js'

export interface EmojiPickerContractProps extends Partial<EmojiPickerOptions> {
  name?: string
  onValueChange?: (value: string) => void
  onRecentChange?: (recent: string[]) => void
  onSkinToneChange?: (tone: EmojiSkinTone) => void
}

export interface EmojiPickerMount {
  update: (next: EmojiPickerContractProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export function emojiPickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: EmojiPickerContractProps) => EmojiPickerMount | Promise<EmojiPickerMount>,
  options: { controlled?: boolean } = {},
): void {
  describe(`${adapter} EmojiPicker contract`, () => {
    let view: EmojiPickerMount | undefined
    let restorePopover: () => void

    beforeEach(() => { restorePopover = mockPopover() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      restorePopover()
      localStorage.clear()
      document.body.replaceChildren()
    })

    it('opens popover, searches, selects emoji with skin tone, tracks recent, and submits via FormData', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      const onValueChange = vi.fn()
      const onSkinToneChange = vi.fn()
      view = await mount(host, {
        label: 'Reaction',
        name: 'emoji',
        clearable: true,
        onValueChange,
        onSkinToneChange,
      })

      const form = host.querySelector('form')!
      const trigger = host.querySelector<HTMLButtonElement>('.emoji-picker-trigger')!
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      trigger.click()
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      // Select medium skin tone, then search for waving hand.
      host.querySelector<HTMLButtonElement>('[data-emoji-tone="\u{1F3FD}"]')!.click()
      await view.flush()
      expect(onSkinToneChange).toHaveBeenCalledWith('\u{1F3FD}')

      const search = host.querySelector<HTMLInputElement>('.emoji-picker-search')!
      search.value = 'waving'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()

      const cell = host.querySelector<HTMLButtonElement>('.emoji-picker-cell')!
      expect(cell.dataset.emojiValue).toBe('👋🏽')
      cell.click()
      await view.flush()

      expect(new FormData(form).get('emoji')).toBe('👋🏽')
      expect(onValueChange).toHaveBeenCalledWith('👋🏽')
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      // Clear resets value to empty string.
      host.querySelector<HTMLButtonElement>('.emoji-picker-clear')!.click()
      await view.flush()
      expect(new FormData(form).get('emoji')).toBe('')
    })

    it('supports inline mode, RTL arrow key navigation in grid, required validation, and form reset', async () => {
      const host = document.createElement('div')
      host.dir = 'rtl'
      document.body.append(host)
      view = await mount(host, {
        label: 'Reaction',
        name: 'emoji',
        inline: true,
        defaultValue: '🎉',
        required: true,
      })

      const form = host.querySelector('form')!
      expect(new FormData(form).get('emoji')).toBe('🎉')

      const cells = [...host.querySelectorAll<HTMLButtonElement>('.emoji-picker-cell')]
      expect(cells.length).toBeGreaterThan(2)
      cells[0]!.focus()
      // In RTL, ArrowLeft advances forward to index 1.
      cells[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
      expect(document.activeElement).toBe(cells[1])

      // Pick index 1, then reset form to restore 🎉.
      cells[1]!.click()
      await view.flush()
      expect(new FormData(form).get('emoji')).toBe(cells[1]!.dataset.emojiValue)

      vi.useFakeTimers()
      try {
        form.reset()
        vi.runAllTimers()
      } finally {
        vi.useRealTimers()
      }
      await view.flush()
      expect(new FormData(form).get('emoji')).toBe('🎉')
    })

    const start = async (props: EmojiPickerContractProps = {}) => {
      const host = document.createElement('div')
      document.body.append(host)
      let all: EmojiPickerContractProps = { label: 'Reaction', name: 'emoji', ...props }
      view = await mount(host, all)
      await view.flush()
      const form = host.querySelector('form')!
      const q = <T extends HTMLElement = HTMLElement>(name: string) => host.querySelector<T>(`.emoji-picker-${name}`)!
      const each = (name: string) => [...host.querySelectorAll<HTMLButtonElement>(`.emoji-picker-${name}`)]
      return {
        host,
        form,
        q,
        cells: () => each('cell'),
        tabs: () => each('tab'),
        value: () => new FormData(form).get('emoji'),
        update: async (next: EmojiPickerContractProps) => {
          all = { ...all, ...next }
          await view!.update(all)
          await view!.flush()
        },
        search: async (text: string) => {
          q<HTMLInputElement>('search').value = text
          q('search').dispatchEvent(new Event('input', { bubbles: true }))
          await view!.flush()
        },
        press: async (key: string, init: KeyboardEventInit = {}) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
          document.activeElement!.dispatchEvent(event)
          await view!.flush()
          return event.defaultPrevented
        },
      }
    }

    it('tells its value and state on the trigger, and keeps a read-only value reachable', async () => {
      const { host, form, q, value } = await start({ defaultValue: '👋🏽', required: true, readOnly: true })
      const trigger = q<HTMLButtonElement>('trigger')
      expect(trigger.getAttribute('role')).toBe('combobox')
      expect(trigger.textContent!.trim()).toBe('👋🏽 Waving hand')
      expect([trigger.disabled, trigger.getAttribute('aria-readonly'), trigger.getAttribute('aria-required')]).toEqual([false, 'true', 'true'])
      trigger.click()
      await view!.flush()
      expect(q('panel').hidden).toBe(true)
      expect([value(), form.checkValidity()]).toEqual(['👋🏽', true])
      // The browser focuses the form input when it rejects it.
      host.querySelector<HTMLInputElement>('.emoji-picker-value')!.focus()
      expect(document.activeElement).toBe(trigger)
    })

    it('keeps the focus on the emoji that was picked, and moves through the grid without leaving its column', async () => {
      const { cells, press, value } = await start({ inline: true, columns: 5, clearable: true })
      const count = cells().length
      expect(count % 5).toBe(1)
      cells()[2]!.focus()
      cells()[2]!.click()
      await view!.flush()
      expect(document.activeElement).toBe(cells()[2])
      expect([cells()[2]!.getAttribute('aria-pressed'), cells()[2]!.tabIndex, cells()[0]!.tabIndex]).toEqual(['true', 0, -1])
      const visited: number[] = []
      for (const key of ['ArrowUp', 'ArrowDown', 'End', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home']) {
        await press(key)
        visited.push(cells().indexOf(document.activeElement as HTMLButtonElement))
      }
      expect(visited).toEqual([2, 7, 9, 14, 15, 15, 10, 10])
      // There is no clear button here, so the chosen emoji clears itself.
      cells()[2]!.click()
      await view!.flush()
      expect(value()).toBe('')
    })

    it('has tabs that work with the keyboard and name the list below them', async () => {
      const { q, tabs, press, search } = await start({ inline: true })
      expect(tabs().map(tab => tab.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1, -1])
      tabs()[0]!.focus()
      await press('ArrowRight')
      expect(document.activeElement).toBe(tabs()[1])
      const panel = document.getElementById(tabs()[1]!.getAttribute('aria-controls')!)!
      expect(panel).toBe(q('grid-host'))
      expect([panel.getAttribute('role'), panel.getAttribute('aria-labelledby')]).toEqual(['tabpanel', tabs()[1]!.id])
      expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true')
      expect(q('grid').getAttribute('aria-label')).toBe('People & Gestures')
      await press('End')
      expect(document.activeElement).toBe(tabs().at(-1))
      await search('rocket')
      expect(tabs().every(tab => tab.getAttribute('aria-selected') === 'false')).toBe(true)
      expect(panel.getAttribute('aria-labelledby')).toBeNull()
    })

    it('names and finds emojis in Ukrainian, and keeps the search to itself', async () => {
      const { form, q, cells, search, press, value } = await start({ locale: 'uk' })
      const outside = vi.fn((event: Event) => event.preventDefault())
      for (const type of ['input', 'change', 'submit']) form.addEventListener(type, outside)
      q('trigger').click()
      await view!.flush()
      expect(document.activeElement).toBe(q('search'))
      expect(cells()[0]!.getAttribute('aria-label')).toBe('Усміхнене обличчя')
      for (const query of ['ракета', 'hfrtnf', 'rocket']) {
        await search(query)
        expect(cells().map(cell => cell.dataset.emojiValue), query).toEqual(['🚀'])
      }
      q('search').dispatchEvent(new Event('change', { bubbles: true }))
      expect(await press('ArrowDown')).toBe(true)
      expect(document.activeElement).toBe(cells()[0])
      q('search').focus()
      // Enter would send the form from an ordinary text field.
      expect(await press('Enter')).toBe(true)
      expect(value()).toBe('🚀')
      expect(document.activeElement).toBe(q('trigger'))
      expect(q('trigger').textContent!.trim()).toBe('🚀 Ракета')
      expect(outside).not.toHaveBeenCalled()
    })

    it('changes its language without losing the focus or the typed search', async () => {
      const { q, cells, search, update } = await start({ inline: true })
      q('search').focus()
      await search('heart')
      const found = cells().length
      await update({ labels: { search: 'Пошук емодзі', skinTone: 'Тон шкіри' } })
      expect([q('search').getAttribute('aria-label'), q('tones').getAttribute('aria-label')]).toEqual(['Пошук емодзі', 'Тон шкіри'])
      expect(document.activeElement).toBe(q('search'))
      expect([q<HTMLInputElement>('search').value, cells().length]).toEqual(['heart', found])
      cells()[1]!.focus()
      await update({ locale: 'uk' })
      expect(document.activeElement).toBe(cells()[1])
      expect(cells()[1]!.getAttribute('aria-label')).toMatch(/[а-яіїєґ]/)
    })

    it('remembers recent emojis in the browser, and goes on when storage is blocked or broken', async () => {
      const key = `emoji-${adapter}`
      localStorage.setItem(key, '["🚀", 5]')
      const { cells, tabs } = await start({ inline: true, recentStorageKey: key })
      expect(tabs()[0]!.dataset.emojiCategory).toBe('recent')
      cells()[0]!.click()
      await view!.flush()
      expect(JSON.parse(localStorage.getItem(key)!)).toEqual(['😀', '🚀'])
      await view!.destroy()
      document.body.replaceChildren()

      localStorage.setItem(key, '{broken')
      const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError') })
      try {
        const next = await start({ inline: true, recentStorageKey: key })
        expect(next.tabs()[0]!.dataset.emojiCategory).toBe('smileys')
        next.cells()[1]!.click()
        await view!.flush()
        expect(next.tabs()[0]!.dataset.emojiCategory).toBe('recent')
        expect(next.value()).toBe('😄')
      } finally {
        blocked.mockRestore()
      }
    })

    it('works in a form without native validation', async () => {
      const { form, q } = await start({ required: true })
      form.noValidate = true
      await Promise.resolve()
      await view!.flush()
      expect(q<HTMLInputElement>('value').required).toBe(false)
      form.dispatchEvent(new Event('submit', { cancelable: true }))
      await view!.flush()
      expect(q('error').textContent).toBe('Choose an emoji.')
      expect(q('trigger').getAttribute('aria-invalid')).toBe('true')
    })

    if (options.controlled !== false) {
      it('keeps controlled value when owner does not update prop', async () => {
        const host = document.createElement('div')
        document.body.append(host)
        const onValueChange = vi.fn()
        view = await mount(host, {
          label: 'Reaction',
          name: 'emoji',
          inline: true,
          value: '🔥',
          onValueChange,
        })

        const form = host.querySelector('form')!
        const first = host.querySelector<HTMLButtonElement>('.emoji-picker-cell')!
        first.click()
        await view.flush()

        expect(onValueChange).toHaveBeenCalledWith(first.dataset.emojiValue)
        expect(new FormData(form).get('emoji')).toBe('🔥')
      })
    }
  })
}
