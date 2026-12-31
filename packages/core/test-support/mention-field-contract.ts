import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MentionFieldOptions, MentionItem, MentionMatch } from '../src/mention-field.js'
import { mockPopover } from './popover.js'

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
    let restorePopover: () => void

    beforeEach(() => { restorePopover = mockPopover() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      restorePopover()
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

    const start = async (props: MentionFieldContractProps = {}) => {
      const host = document.createElement('div')
      document.body.append(host)
      let all: MentionFieldContractProps = { label: 'Comment', name: 'comment', mentionsName: 'mentions', items: samplePeople, ...props }
      view = await mount(host, all)
      await view.flush()
      const form = host.querySelector('form')!
      const field = host.querySelector<HTMLTextAreaElement>('.mention-field-input')!
      const q = (name: string) => host.querySelector<HTMLElement>(`.mention-field-${name}`)!
      return {
        form,
        field,
        q,
        options: () => [...host.querySelectorAll<HTMLElement>('.mention-field-option')].map(option => option.dataset.value),
        update: async (next: MentionFieldContractProps) => {
          all = { ...all, ...next }
          await view!.update(all)
          await view!.flush()
        },
        /** Changes the text as a browser does: first the value and the caret, then the event. */
        type: async (text: string, caret = text.length, init: InputEventInit = {}) => {
          field.focus()
          field.value = text
          field.setSelectionRange(caret, caret)
          field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', ...init }))
          await view!.flush()
        },
        press: async (key: string, init: KeyboardEventInit = {}) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
          field.dispatchEvent(event)
          await view!.flush()
          return event.defaultPrevented
        },
      }
    }
    const caretOf = (field: HTMLTextAreaElement) => [field.selectionStart, field.selectionEnd]

    it('inserts in the middle of the text as an edit that can be undone, and puts the caret after it', async () => {
      const { form, field, type, press } = await start()
      const typed: string[] = []
      form.addEventListener('input', () => typed.push(`${field.value}|${JSON.parse(String(new FormData(form).get('mentions'))).length}`))
      await type('Ask @ta about it', 7)
      typed.length = 0
      const execCommand = vi.fn((_command: string, _ui: boolean, text: string) => {
        field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end')
        field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }))
        return true
      })
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
      try {
        await press('Enter')
      } finally {
        Reflect.deleteProperty(document, 'execCommand')
      }
      expect(execCommand).toHaveBeenCalledWith('insertText', false, '@taras')
      expect(field.value).toBe('Ask @taras about it')
      expect(caretOf(field)).toEqual([10, 10])
      // One edit, and the form already knows the new mention.
      expect(typed).toEqual(['Ask @taras about it|1'])
      await type('Ask @taras about @ol', 20)
      typed.length = 0
      await press('Enter')
      expect(typed).toEqual(['Ask @taras about @olena |2'])
    })

    it('removes a finished mention as a whole, but a mention being typed by letters', async () => {
      const { field, type, press, options } = await start()
      await type('Hi @ta')
      await press('Enter')
      await type('Hi @taras', 9, { inputType: 'deleteContentBackward' })
      expect(options()).toEqual([])
      expect(await press('Backspace')).toBe(false)
      expect(caretOf(field)).toEqual([3, 9])
      field.setSelectionRange(3, 3)
      await press('Delete')
      expect(caretOf(field)).toEqual([3, 9])
      await type('Hi @ol')
      await press('Backspace')
      expect(caretOf(field)).toEqual([6, 6])
    })

    it('leaves the keys that belong to the text and the application', async () => {
      const { type, press, field, options } = await start()
      await type('@')
      for (const key of ['Home', 'End', 'ArrowLeft']) expect(await press(key), key).toBe(false)
      expect(await press('Enter', { ctrlKey: true })).toBe(false)
      expect(await press('Enter', { shiftKey: true })).toBe(false)
      expect(await press('Enter', { isComposing: true })).toBe(false)
      expect(field.value).toBe('@')
      expect(await press('ArrowDown')).toBe(true)
      expect(document.getElementById(field.getAttribute('aria-activedescendant')!)!.dataset.value).toBe('taras')
      field.setSelectionRange(0, 0)
      field.dispatchEvent(new KeyboardEvent('keyup', { key: 'Home', bubbles: true }))
      await view!.flush()
      expect(options()).toEqual([])
      // With nobody to choose, Enter starts a new line and Tab leaves the field.
      await type('@nobody')
      expect(await press('Enter')).toBe(false)
      expect(await press('Tab')).toBe(false)
    })

    it('has a list of people only when there are people, and otherwise says why not', async () => {
      const { q, field, type } = await start()
      await type('@o')
      expect(document.getElementById(field.getAttribute('aria-controls')!)).toBe(q('list'))
      expect([q('list').hidden, q('empty').hidden, field.getAttribute('aria-expanded')]).toEqual([false, true, 'true'])
      expect(q('list').getAttribute('role')).toBe('listbox')
      expect([...q('list').children].every(child => child.getAttribute('role') === 'option')).toBe(true)
      await type('@nobody')
      expect([q('popup').hidden, q('list').hidden, q('empty').hidden, field.getAttribute('aria-expanded')]).toEqual([false, true, false, 'false'])
      expect(q('empty').textContent).toBe('No matching people.')
      expect(q('status').textContent).toBe('No matching people.')
    })

    it('loads people, ignores a late answer and an aborted one, and recovers from a failure', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        const calls: { query: string; signal: AbortSignal; resolve: (items: MentionItem[]) => void; reject: (error: Error) => void }[] = []
        const { q, type, press, field, options, form } = await start({
          items: [],
          loadItems: (query, { signal }) => new Promise((resolve, reject) => { calls.push({ query, signal, resolve, reject }) }),
        })
        const settle = async () => {
          for (let turn = 0; turn < 5; turn += 1) await Promise.resolve()
          await view!.flush()
        }
        const next = async () => {
          vi.advanceTimersByTime(1000)
          await settle()
        }
        await type('@')
        await settle()
        expect(calls.map(call => call.query)).toEqual([''])
        expect(q('empty').textContent).toBe('Loading people…')
        await type('@t')
        await type('@ta')
        await next()
        // Quick typing asks once, for the last text.
        expect(calls.map(call => call.query)).toEqual(['', 'ta'])
        expect(calls.map(call => call.signal.aborted)).toEqual([true, false])
        calls[1]!.resolve([samplePeople[1]!])
        await settle()
        calls[0]!.resolve([samplePeople[0]!])
        await settle()
        expect(options()).toEqual(['taras'])
        await type('@tar')
        await next()
        calls[2]!.reject(new Error('offline'))
        await settle()
        expect(q('empty').textContent).toBe('Could not load people. Type to try again.')
        await type('@tara')
        await next()
        calls[3]!.resolve([samplePeople[1]!])
        await settle()
        await press('Enter')
        expect(field.value).toBe('@taras ')
        expect(JSON.parse(String(new FormData(form).get('mentions')))).toEqual([expect.objectContaining({ value: 'taras' })])
        // Leaving the text stops a load that nobody waits for.
        await type('@taras @o')
        await settle()
        expect(calls).toHaveLength(5)
        await press('Escape')
        expect(calls[4]!.signal.aborted).toBe(true)
      } finally {
        vi.useRealTimers()
      }
    })

    it('works in a form without native validation', async () => {
      const { form, field, q } = await start({ required: true })
      form.noValidate = true
      await Promise.resolve()
      await view!.flush()
      expect([field.required, field.getAttribute('aria-required')]).toEqual([false, 'true'])
      form.dispatchEvent(new Event('submit', { cancelable: true }))
      await view!.flush()
      expect(q('error').textContent).toBe('Enter a message.')
      expect(field.getAttribute('aria-describedby')).toContain(q('error').id)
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

      it('keeps the caret and reports the mentions of the new text while the owner accepts edits', async () => {
        const seen: [string, number][] = []
        let accepted = Promise.resolve()
        const { field, type, press, update } = await start({
          value: 'Dear',
          onValueChange: (value, mentions) => {
            seen.push([value, mentions.length])
            accepted = update({ value })
          },
        })
        const settle = async () => {
          await accepted
          await view!.flush()
        }
        await type('De@tar ar', 6)
        await settle()
        expect([field.value, caretOf(field), field.getAttribute('aria-expanded')]).toEqual(['De@tar ar', [6, 6], 'false'])
        await type('@taras Dear', 6)
        await settle()
        expect(caretOf(field)).toEqual([6, 6])
        await press('Enter')
        await settle()
        expect([field.value, caretOf(field)]).toEqual(['@taras Dear', [6, 6]])
        await type('@taras and @ol, dear', 14)
        await settle()
        await press('Enter')
        await settle()
        expect([field.value, caretOf(field)]).toEqual(['@taras and @olena, dear', [17, 17]])
        expect(seen).toEqual([['De@tar ar', 0], ['@taras Dear', 1], ['@taras Dear', 1], ['@taras and @ol, dear', 1], ['@taras and @olena, dear', 2]])
      })
    }
  })
}
