import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EmojiPickerOptions, EmojiSkinTone } from '../src/emoji-picker.js'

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

    afterEach(async () => {
      await view?.destroy()
      view = undefined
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
