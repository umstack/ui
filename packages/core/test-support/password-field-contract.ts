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
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const input = () => host.querySelector<HTMLInputElement>('.password-field-input')!
    const toggle = () => host.querySelector<HTMLButtonElement>('.password-field-toggle')!
    const rules = () => [...host.querySelectorAll<HTMLLIElement>('.password-field-rule')]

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
      expect(toggle().getAttribute('aria-pressed')).toBe('false')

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

      // Show button reveals password and updates aria-pressed
      toggle().click()
      await settle()
      expect(input().type).toBe('text')
      expect(toggle().getAttribute('aria-pressed')).toBe('true')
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
  })
}
