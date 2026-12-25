import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MentionFieldOptions, MentionItem, MentionMatch } from '../src/mention-field.js'

export interface MentionFieldContractProps extends Partial<MentionFieldOptions> {
  name?: string
  mentionsName?: string
  onValueChange?: (value: string, mentions: MentionMatch[]) => void
  onSelect?: (item: MentionItem) => void
}

export interface MentionFieldMount {
  update: (next: MentionFieldContractProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

const samplePeople: MentionItem[] = [
  { value: 'olena', label: 'Olena Koval', handle: 'olena', description: 'Teacher' },
  { value: 'taras', label: 'Taras Shevchenko', handle: 'taras', description: 'Reviewer' },
  { value: 'archived', label: 'Archived', handle: 'archived', disabled: true },
]

export function mentionFieldContract(
  adapter: string,
  mount: (host: HTMLElement, initial: MentionFieldContractProps) => MentionFieldMount | Promise<MentionFieldMount>,
  options: { controlled?: boolean } = {},
): void {
  describe(`${adapter} MentionField contract`, () => {
    let view: MentionFieldMount | undefined

    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    it('opens suggestions on @, inserts mention with keyboard, and submits text + mentions', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      const onValueChange = vi.fn()
      const onSelect = vi.fn()
      view = await mount(host, {
        label: 'Comment',
        name: 'comment',
        mentionsName: 'mentions',
        items: samplePeople,
        onValueChange,
        onSelect,
      })

      const form = host.querySelector('form')!
      const textarea = host.querySelector<HTMLTextAreaElement>('.mention-field-input')!
      expect(textarea.getAttribute('aria-expanded')).toBe('false')

      textarea.focus()
      textarea.value = 'Hello @ol'
      textarea.setSelectionRange(9, 9)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()

      expect(textarea.getAttribute('aria-expanded')).toBe('true')
      expect(host.querySelectorAll('.mention-field-option')).toHaveLength(1)

      textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()

      expect(textarea.value).toBe('Hello @olena ')
      expect(textarea.getAttribute('aria-expanded')).toBe('false')
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'olena' }))
      expect(onValueChange).toHaveBeenLastCalledWith('Hello @olena ', [expect.objectContaining({ value: 'olena', handle: 'olena' })])
      expect(new FormData(form).get('comment')).toBe('Hello @olena ')
      expect(JSON.parse(String(new FormData(form).get('mentions')))).toHaveLength(1)
    })

    it('supports Escape dismissal, pointer click selection, required validation, and form reset', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      view = await mount(host, {
        label: 'Comment',
        name: 'comment',
        defaultValue: 'Initial',
        items: samplePeople,
        required: true,
      })

      const form = host.querySelector('form')!
      const textarea = host.querySelector<HTMLTextAreaElement>('.mention-field-input')!

      textarea.value = 'Ping @'
      textarea.setSelectionRange(6, 6)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      expect(textarea.getAttribute('aria-expanded')).toBe('true')

      textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(textarea.getAttribute('aria-expanded')).toBe('false')

      // Re-trigger via new token and pick by pointer click.
      textarea.value = 'Hi @tar'
      textarea.setSelectionRange(7, 7)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      host.querySelector<HTMLElement>('.mention-field-option[data-value="taras"]')!.click()
      await view.flush()
      expect(textarea.value).toBe('Hi @taras ')

      // Reset restores defaultValue.
      vi.useFakeTimers()
      try {
        form.reset()
        vi.runAllTimers()
      } finally {
        vi.useRealTimers()
      }
      await view.flush()
      expect(new FormData(form).get('comment')).toBe('Initial')

      // Clearing triggers required native validation.
      textarea.value = ''
      textarea.setSelectionRange(0, 0)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      expect(form.checkValidity()).toBe(false)
    })

    if (options.controlled !== false) {
      it('keeps controlled value when owner does not accept the edit', async () => {
        const host = document.createElement('div')
        document.body.append(host)
        const onValueChange = vi.fn()
        view = await mount(host, {
          label: 'Comment',
          name: 'comment',
          value: 'Locked',
          items: samplePeople,
          onValueChange,
        })

        const textarea = host.querySelector<HTMLTextAreaElement>('.mention-field-input')!
        textarea.value = 'Changed'
        textarea.setSelectionRange(7, 7)
        textarea.dispatchEvent(new Event('input', { bubbles: true }))
        await view.flush()

        expect(onValueChange).toHaveBeenCalledWith('Changed', [])
        expect(textarea.value).toBe('Locked')
      })
    }
  })
}
