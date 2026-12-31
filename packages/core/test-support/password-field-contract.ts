import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPasswordRules } from '../src/password-field.js'
import type { PasswordFieldOptions } from '../src/password-field.js'

export interface PasswordFieldContractProps
  extends Omit<PasswordFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export interface PasswordFieldHarness {
  update(props: PasswordFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared PasswordField contract mounted inside a native form across all seven adapters. */
export function passwordFieldContract(
  name: string,
  mount: (host: HTMLElement, props: PasswordFieldContractProps) => PasswordFieldHarness | Promise<PasswordFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} PasswordField`, () => {
    let host: HTMLElement
    let app: PasswordFieldHarness | undefined

    const start = async (props: PasswordFieldContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    let answer: (() => void | Promise<void>) | undefined
    const settle = async () => {
      await app!.flush()
      const accept = answer
      answer = undefined
      await accept?.()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const input = () => host.querySelector<HTMLInputElement>('.password-field-input')!
    const toggle = () => host.querySelector<HTMLButtonElement>('.password-field-toggle')!
    const rules = () => [...host.querySelectorAll<HTMLLIElement>('.password-field-rule')]

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: PasswordFieldContractProps) => {
      let current: PasswordFieldContractProps = {
        ...props,
        onValueChange: (value: string) => {
          props.onValueChange?.(value)
          current = { ...current, value }
          answer = () => app!.update(current)
        },
      }
      await start(current)
      await settle()
      return {
        update: async (next: Partial<PasswordFieldContractProps>) => {
          current = { ...current, ...next }
          await app!.update(current)
          await settle()
        },
      }
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = answer = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('uses correct autocomplete, toggles visibility, allows paste, and validates clear rules', async () => {
      await start({
        name: 'password',
        label: 'New password',
        purpose: 'new-password',
        rules: createPasswordRules({ minLength: 10, disallowEdgeSpaces: true }),
        required: true,
      })

      expect(input().type).toBe('password')
      expect(input().getAttribute('autocomplete')).toBe('new-password')
      // The label says what the button does, so a pressed state would say it twice and the wrong way round.
      expect([toggle().getAttribute('aria-label'), toggle().hasAttribute('aria-pressed')]).toEqual(['Show password', false])

      // Paste is never blocked
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true })
      input().dispatchEvent(pasteEvent)
      expect(pasteEvent.defaultPrevented).toBe(false)

      // Typing a short password fails rule validation
      input().value = 'short'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(rules().map(r => r.dataset.met)).toEqual(['false', 'true'])
      expect(form().checkValidity()).toBe(false)

      // Typing a compliant password satisfies rules and submits in FormData
      input().value = 'correct-horse-battery'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(rules().map(r => r.dataset.met)).toEqual(['true', 'true'])
      expect(form().checkValidity()).toBe(true)
      expect(new FormData(form()).get('password')).toBe('correct-horse-battery')

      // Show button reveals the password and then offers to hide it
      toggle().click()
      await settle()
      expect(input().type).toBe('text')
      expect([toggle().getAttribute('aria-label'), toggle().hasAttribute('aria-pressed')]).toEqual(['Hide password', false])
      expect(host.querySelector('.password-field-status')?.textContent).toBe('Password shown.')

      // Reset clears password and re-masks it
      form().reset()
      await settle()
      expect(input().type).toBe('password')
      expect(input().value).toBe('')
    })

    it('supports disabled and readOnly states cleanly', async () => {
      const view = await start({ name: 'password', label: 'Password', defaultValue: 'secret123456', disabled: true })
      expect(input().disabled).toBe(true)
      expect(toggle().disabled).toBe(true)
      expect(new FormData(form()).get('password')).toBeNull()

      await view.update({ name: 'password', label: 'Password', defaultValue: 'secret123456', readOnly: true })
      await settle()
      expect(input().readOnly).toBe(true)
      expect(new FormData(form()).get('password')).toBe('secret123456')
    })

    it.runIf(controlled)('respects controlled ownership', async () => {
      const onValueChange = vi.fn()
      const props: PasswordFieldContractProps = { name: 'password', label: 'Password', value: 'locked-value', onValueChange }
      const view = await start(props)
      input().value = 'changed'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenCalledWith('changed')
      expect(input().value).toBe('locked-value')

      await view.update({ ...props, value: 'changed' })
      await settle()
      expect(input().value).toBe('changed')
    })

    it('never writes the password into the page source', async () => {
      const bubbled: unknown[] = []
      host.addEventListener('um-value-change', event => bubbled.push((event as CustomEvent).detail))
      await start({ name: 'password', label: 'Password', defaultValue: 'stored-secret-1' })
      expect(input().value).toBe('stored-secret-1')
      input().value = 'typed-secret-2'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      toggle().click()
      await settle()
      expect(new FormData(form()).get('password')).toBe('typed-secret-2')
      expect(host.outerHTML).not.toMatch(/secret/)
      expect(JSON.stringify(bubbled)).not.toContain('secret')
      expect([input().getAttribute('spellcheck'), input().getAttribute('autocapitalize')]).toEqual(['false', 'none'])
    })

    it('keeps the caret when shown, and hides the password again before the form is sent', async () => {
      await start({ name: 'password', label: 'Password', defaultValue: 'abcdef' })
      input().focus()
      input().setSelectionRange(3, 3)
      toggle().click()
      await settle()
      expect([input().type, input().selectionStart, input().selectionEnd]).toEqual(['text', 3, 3])
      const typesAtSubmit: string[] = []
      form().addEventListener('submit', event => {
        event.preventDefault()
        typesAtSubmit.push(input().type)
      })
      form().requestSubmit()
      await settle()
      expect([typesAtSubmit, input().type]).toEqual([['password'], 'password'])
    })

    it('says how long a password must be, and counts letters rather than code units', async () => {
      await start({ name: 'password', label: 'Password', minLength: 4, maxLength: 6 })
      const enter = async (value: string) => {
        input().value = value
        input().dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
        return input().validationMessage
      }
      expect(await enter('🙂🙂🙂')).toContain('4')
      expect(await enter('їїйй'.normalize('NFD'))).toBe('')
      expect(await enter('їїйййй'.normalize('NFD'))).toBe('')
      expect(await enter('1234567')).toContain('6')
    })

    it.runIf(controlled)('keeps the caret while a controlled owner accepts every key', async () => {
      await startOwned({ name: 'password', label: 'Password', value: 'acd' })
      const field = input()
      field.focus()
      field.value = 'abcd'
      field.setSelectionRange(2, 2)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([field.value, field.selectionStart]).toEqual(['abcd', 2])
      expect(input()).toBe(field)
    })
  })
}
