import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TagInputOptions, TagInputRejection } from '../src/tag-input.js'

export interface TagInputContractProps extends Omit<TagInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string[]) => void
  onReject?: (rejected: TagInputRejection[]) => void
}

export interface TagInputHarness {
  update(props: TagInputContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared TagInput contract mounted inside a native form across all seven adapters. */
export function tagInputContract(
  name: string,
  mount: (host: HTMLElement, props: TagInputContractProps) => TagInputHarness | Promise<TagInputHarness>,
  { controlled = true } = {},
) {
  describe(`${name} TagInput`, () => {
    let host: HTMLElement
    let app: TagInputHarness | undefined

    const start = async (props: TagInputContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const input = () => host.querySelector<HTMLInputElement>('.tag-input-input')!
    const tags = () => [...host.querySelectorAll<HTMLElement>('.tag-input-tag-text')].map(el => el.textContent?.trim())
    const removeButtons = () => [...host.querySelectorAll<HTMLButtonElement>('.tag-input-remove')]
    const errorEl = () => host.querySelector<HTMLElement>('.tag-input-error')!
    const statusEl = () => host.querySelector<HTMLElement>('.tag-input-status')!
    const submitted = () => new FormData(form()).getAll('emails')

    const typeAndEnter = async (text: string) => {
      input().focus()
      input().value = text
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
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

    it('adds typed values, submits all values via FormData, and names every control', async () => {
      const seen: unknown[] = []
      await start({
        name: 'emails',
        label: 'Invite emails',
        type: 'email',
        placeholder: 'Add email',
        defaultValue: ['anna@edu.ua'],
        onValueChange: next => seen.push([next, submitted()]),
      })
      expect(input().labels?.[0]?.textContent?.trim()).toBe('Invite emails')
      expect(tags()).toEqual(['anna@edu.ua'])
      expect(submitted()).toEqual(['anna@edu.ua'])
      expect(removeButtons()[0]!.getAttribute('aria-label')).toBe('Remove anna@edu.ua')

      await typeAndEnter('bohdan@edu.ua')
      expect(tags()).toEqual(['anna@edu.ua', 'bohdan@edu.ua'])
      expect(submitted()).toEqual(['anna@edu.ua', 'bohdan@edu.ua'])
      expect(seen).toEqual([[['anna@edu.ua', 'bohdan@edu.ua'], ['anna@edu.ua', 'bohdan@edu.ua']]])
      expect(statusEl().textContent).toContain('bohdan@edu.ua')
    })

    it('splits pasted lists and refuses duplicates and invalid entries with a clear message', async () => {
      await start({ name: 'emails', label: 'Emails', type: 'email', defaultValue: ['anna@edu.ua'] })
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: { getData: () => 'ANNA@edu.ua, wrong, olena@edu.ua; petro@edu.ua' },
      })
      input().focus()
      input().dispatchEvent(pasteEvent)
      await settle()

      expect(tags()).toEqual(['anna@edu.ua', 'olena@edu.ua', 'petro@edu.ua'])
      expect(submitted()).toEqual(['anna@edu.ua', 'olena@edu.ua', 'petro@edu.ua'])
      expect(errorEl().hidden).toBe(false)
      expect(errorEl().textContent).toContain('1 duplicate')
      expect(errorEl().textContent).toContain('1 invalid')
    })

    it('removes tags with Backspace on empty input, keyboard navigation, and click', async () => {
      await start({ name: 'emails', label: 'Tags', defaultValue: ['one', 'two', 'three'] })
      input().focus()
      input().setSelectionRange(0, 0)
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
      await settle()
      expect(tags()).toEqual(['one', 'two'])

      // ArrowLeft from start of input focuses last tag remove button, Delete removes it
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await settle()
      expect(document.activeElement).toBe(removeButtons()[1])
      removeButtons()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }))
      await settle()
      expect(tags()).toEqual(['one'])

      removeButtons()[0]!.click()
      await settle()
      expect(tags()).toEqual([])
      expect(submitted()).toEqual([])
    })

    it('enforces required, supports form reset and cancelled reset, and honors disabled and readOnly', async () => {
      const view = await start({ name: 'emails', label: 'Emails', required: true, defaultValue: ['init@edu.ua'] })
      expect(form().checkValidity()).toBe(true)

      removeButtons()[0]!.click()
      await settle()
      expect(tags()).toEqual([])
      expect(form().checkValidity()).toBe(false)

      // Cancelled reset leaves empty state
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(tags()).toEqual([])
      form().removeEventListener('reset', cancel)

      // Accepted reset restores defaultValue
      form().reset()
      await settle()
      expect(tags()).toEqual(['init@edu.ua'])
      expect(submitted()).toEqual(['init@edu.ua'])

      // Disabled excludes from FormData
      await view.update({ name: 'emails', label: 'Emails', defaultValue: ['init@edu.ua'], disabled: true })
      await settle()
      expect(input().disabled).toBe(true)
      expect(submitted()).toEqual([])

      // ReadOnly submits values but blocks removal
      await view.update({ name: 'emails', label: 'Emails', defaultValue: ['init@edu.ua'], readOnly: true })
      await settle()
      expect(input().readOnly).toBe(true)
      expect(submitted()).toEqual(['init@edu.ua'])
    })

    it.runIf(controlled)('respects controlled ownership when owner accepts or rejects changes', async () => {
      const onValueChange = vi.fn()
      const props: TagInputContractProps = { name: 'emails', label: 'Emails', value: ['fixed@edu.ua'], onValueChange }
      const view = await start(props)

      await typeAndEnter('next@edu.ua')
      expect(onValueChange).toHaveBeenCalledWith(['fixed@edu.ua', 'next@edu.ua'])
      expect(tags()).toEqual(['fixed@edu.ua'])

      await view.update({ ...props, value: ['fixed@edu.ua', 'next@edu.ua'] })
      await settle()
      expect(tags()).toEqual(['fixed@edu.ua', 'next@edu.ua'])
    })

    it('adds typed text when the focus leaves, unless told not to', async () => {
      const outside = document.createElement('button')
      document.body.append(outside)
      const view = await start({ name: 'emails', label: 'Tags' })
      const leave = async (text: string) => {
        input().focus()
        input().value = text
        input().dispatchEvent(new Event('input', { bubbles: true }))
        outside.focus()
        await settle()
      }
      await leave('one')
      expect(tags()).toEqual(['one'])
      await view.update({ name: 'emails', label: 'Tags', addOnBlur: false })
      await leave('two')
      expect(tags()).toEqual(['one'])
    })

    it('keeps the field and the focus while tags come and go', async () => {
      await start({ name: 'emails', label: 'Tags', defaultValue: ['one', 'two', 'three'] })
      const field = input()
      await typeAndEnter('four')
      expect(input()).toBe(field)
      expect(document.activeElement).toBe(field)

      removeButtons()[1]!.focus()
      removeButtons()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }))
      await settle()
      expect(document.activeElement).toBe(removeButtons()[1])
      expect(removeButtons()[1]!.getAttribute('aria-label')).toBe('Remove three')
    })

    it('waits for an input method to finish, names what it skipped, and does not empty the field on a held key', async () => {
      await start({ name: 'emails', label: 'Tags', maxTags: 3, defaultValue: ['знак', 'Мар’яна'] })
      input().focus()
      input().value = 'に,ほ'
      input().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
      await settle()
      expect([tags().length, input().value]).toEqual([2, 'に,ほ'])
      input().value = ''
      input().dispatchEvent(new Event('input', { bubbles: true }))

      const paste = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(paste, 'clipboardData', { value: { getData: () => "мар'яна\nновий\nзайвий" } })
      input().dispatchEvent(paste)
      await settle()
      expect(tags()).toEqual(['знак', 'Мар’яна', 'новий'])
      expect(errorEl().textContent).toMatch(/мар'яна.*зайвий/)
      // The error is already announced. Saying it twice would only add noise.
      expect(statusEl().textContent).toBe('')

      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', repeat: true, bubbles: true, cancelable: true }))
      await settle()
      expect(tags()).toHaveLength(3)
    })
  })
}
