import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PhoneFieldOptions } from '../src/phone-field.js'

export interface PhoneFieldContractProps extends Omit<PhoneFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onCountryChange?: (country: string | undefined) => void
}

export interface PhoneFieldHarness {
  /** Replace all component props on the mounted instance. */
  update(props: PhoneFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount PhoneField inside a native form in `host`. Web Components have no controlled mode. */
export function phoneFieldContract(
  name: string,
  mount: (host: HTMLElement, props: PhoneFieldContractProps) => PhoneFieldHarness | Promise<PhoneFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} PhoneField`, () => {
    let host: HTMLElement
    let app: PhoneFieldHarness | undefined
    let shown: WeakSet<Element>
    const start = async (props: PhoneFieldContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    // Form resets and focus checks run after the event that caused them.
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const part = <T extends HTMLElement = HTMLInputElement>(value: string) => host.querySelector<T>(`.phone-field-${value}`)!
    const options = () => [...host.querySelectorAll<HTMLElement>('[role="option"]')]
    const names = () => options().map(option => option.querySelector('.phone-field-option-name')!.textContent)
    const submitted = () => new FormData(form()).get('phone')
    const text = (id: string | null) => id && document.getElementById(id)?.textContent?.replace(/\s+/g, ' ').trim()
    /** Applies the browser's part of an edit, then the event it sends. */
    const edit = async (value: string, caret = value.length, inputType = 'insertText') => {
      const input = part('input')
      input.focus()
      input.value = value
      input.setSelectionRange(caret, caret)
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }))
      await settle()
    }
    const press = async (target: HTMLElement, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      await settle()
      return event
    }
    const search = async (query: string) => {
      part('search').value = query
      part('search').dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }
    /** Counts that follow each other quickly wait for the end of the interval. */
    const announceDelay = async () => {
      await vi.advanceTimersByTimeAsync(1000)
      await settle()
    }
    const openList = async () => {
      part('country').focus()
      part('country').click()
      await settle()
    }
    const leave = async () => {
      part('input').blur()
      await settle()
    }
    /** Some templates put a space between the name and the code. */
    const active = () => String(text(part('search').getAttribute('aria-activedescendant'))).replace(' +', '+')

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      // jsdom has no popover API, and refuses focus inside a popover because its stylesheet hides one.
      shown = new WeakSet()
      const { matches } = Element.prototype
      Object.defineProperties(HTMLElement.prototype, {
        showPopover: { configurable: true, value(this: HTMLElement) { shown.add(this); this.style.display = 'block' } },
        hidePopover: { configurable: true, value(this: HTMLElement) { shown.delete(this); this.style.display = '' } },
        matches: {
          configurable: true,
          value(this: HTMLElement, selector: string) { return selector === ':popover-open' ? shown.has(this) : matches.call(this, selector) },
        },
      })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      for (const key of ['showPopover', 'hidePopover', 'matches']) Reflect.deleteProperty(HTMLElement.prototype, key)
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('names its native controls and submits one international value', async () => {
      await start({ label: 'Mobile', description: 'For delivery', name: 'phone', placeholder: '67 123 45 67', defaultValue: '+380671234567' })
      const input = part('input')
      expect([input.type, input.value, input.placeholder, input.autocomplete, input.dir]).toEqual(['tel', '67 123 45 67', '67 123 45 67', 'tel', 'ltr'])
      expect(input.labels?.[0]?.textContent?.trim()).toBe('Mobile')
      expect(text(input.getAttribute('aria-describedby'))).toBe('For delivery')
      const group = host.querySelector('.phone-field')!
      expect([group.getAttribute('role'), text(group.getAttribute('aria-labelledby'))?.trim()]).toEqual(['group', 'Mobile'])
      const button = part<HTMLButtonElement>('country')
      expect([button.type, button.textContent?.trim(), button.getAttribute('aria-expanded')]).toEqual(['button', 'UA +380', 'false'])
      expect(button.getAttribute('aria-label')).toBe('Country: Ukraine, UA +380')
      expect(submitted()).toBe('+380671234567')
      expect(options()).toHaveLength(0)
    })

    it('formats typed digits without moving the cursor and has the form value ready for the callback', async () => {
      const values: unknown[] = []
      await start({ name: 'phone', defaultCountry: 'UA', onValueChange: value => values.push([value, submitted()]) })
      expect(part('input').getAttribute('aria-label')).toBe('Phone number')
      await edit('0671')
      expect([part('input').value, submitted()]).toEqual(['067 1', '+380671'])
      await edit('067 1234567')
      await edit('067 9123 45 67', 5)
      expect([part('input').value, part('input').selectionStart]).toEqual(['067 912 34 567', 5])
      await edit('067 123 45 67')
      await leave()
      expect([part('input').value, submitted()]).toEqual(['67 123 45 67', '+380671234567'])
      expect(values).toEqual(['+380671', '+380671234567', '+3806791234567', '+380671234567'].map(value => [value, value]))
    })

    it('takes a pasted international number, switches the country, and announces it', async () => {
      const onValueChange = vi.fn()
      const onCountryChange = vi.fn()
      await start({ name: 'phone', defaultCountry: 'UA', onValueChange, onCountryChange })
      await edit('+48 512-345-678', undefined, 'insertFromPaste')
      expect([part('input').value, part('input').selectionStart, submitted()]).toEqual(['512 345 678', 11, '+48512345678'])
      expect(part('country').textContent?.trim()).toBe('PL +48')
      expect(part<HTMLElement>('status').textContent).toBe('Country: Poland, +48')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('+48512345678')
      expect(onCountryChange).toHaveBeenCalledExactlyOnceWith('PL')
    })

    it('searches the list and chooses a country from the keyboard', async () => {
      const onValueChange = vi.fn()
      const onCountryChange = vi.fn()
      await start({
        name: 'phone', locale: 'uk', countries: ['UA', 'PL', 'DE', 'US'], defaultCountry: 'UA', defaultValue: '+380671234567',
        onValueChange, onCountryChange,
      })
      expect((await press(part('country'), 'ArrowDown')).defaultPrevented).toBe(true)
      const popup = part<HTMLElement>('popup')
      expect([shown.has(popup), part('country').getAttribute('aria-expanded')]).toEqual([true, 'true'])
      expect(document.activeElement).toBe(part('search'))
      expect(names()).toEqual(['Німеччина', 'Польща', 'Сполучені Штати', 'Україна'])
      expect([active(), options().map(option => option.getAttribute('aria-selected'))]).toEqual(['Україна+380', ['false', 'false', 'false', 'true']])
      await press(part('search'), 'ArrowUp')
      expect(active()).toBe('Сполучені Штати+1')
      await search('поль')
      await announceDelay()
      expect([names(), active(), part<HTMLElement>('status').textContent]).toEqual([['Польща'], 'Польща+48', '1 country available.'])
      expect((await press(part('search'), 'Enter')).defaultPrevented).toBe(true)
      expect([shown.has(popup), options().length, document.activeElement]).toEqual([false, 0, part('input')])
      expect([part('input').value, submitted()]).toEqual(['671 234 567', '+48671234567'])
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('+48671234567')
      expect(onCountryChange).toHaveBeenCalledExactlyOnceWith('PL')
    })

    it('chooses with a click, says when nothing matches, and closes without a change', async () => {
      const onCountryChange = vi.fn()
      await start({ name: 'phone', defaultCountry: 'UA', onCountryChange })
      await openList()
      await search('zzz')
      await announceDelay()
      expect([options().length, part<HTMLElement>('empty').hidden, part<HTMLElement>('status').textContent]).toEqual([0, false, 'No countries found.'])
      expect((await press(part('search'), 'Escape')).defaultPrevented).toBe(true)
      expect([shown.has(part('popup')), document.activeElement, onCountryChange.mock.calls.length]).toEqual([false, part('country'), 0])
      await openList()
      expect(part('search').value).toBe('')
      part('input').focus()
      await settle()
      expect(part('country').getAttribute('aria-expanded')).toBe('false')
      await openList()
      await search('+49')
      options()[0]!.click()
      await settle()
      expect([part('country').textContent?.trim(), document.activeElement]).toEqual(['DE +49', part('input')])
      expect(onCountryChange).toHaveBeenCalledExactlyOnceWith('DE')
    })

    it('blocks an incomplete number and explains it once the edit ends', async () => {
      await start({ name: 'phone', label: 'Mobile', defaultCountry: 'UA' })
      const input = part('input')
      await edit('67 12')
      expect([input.getAttribute('aria-invalid'), form().checkValidity()]).toEqual([null, false])
      await settle()
      await leave()
      expect([input.value, input.getAttribute('aria-invalid')]).toEqual(['67 12', 'true'])
      expect(text(input.getAttribute('aria-describedby'))).toBe('This number is too short. Add the missing digits.')
      await edit('67 1234567')
      expect([form().checkValidity(), input.getAttribute('aria-describedby'), part<HTMLElement>('error').hidden]).toEqual([true, null, true])
    })

    it('uses the application check for numbers of the right length', async () => {
      const validate = vi.fn((value: string, country: string) => value.startsWith('+38044') ? `${country}: not a mobile number` : undefined)
      await start({ name: 'phone', defaultCountry: 'UA', validate })
      await edit('4412')
      expect(validate).not.toHaveBeenCalled()
      await edit('441234567')
      await leave()
      expect([part<HTMLElement>('error').textContent, form().checkValidity()]).toEqual(['UA: not a mobile number', false])
    })

    it('requires a number, natively or through ARIA in a novalidate form', async () => {
      await start({ name: 'phone', required: true })
      expect([part('input').required, part<HTMLElement>('error').hidden, form().checkValidity()]).toEqual([true, true, false])
      await settle()
      expect(part<HTMLElement>('error').textContent).toBe('Enter a phone number.')
      form().reset()
      form().noValidate = true
      await settle()
      expect([part('input').required, part('input').getAttribute('aria-required'), part<HTMLElement>('error').hidden]).toEqual([false, 'true', true])
      form().addEventListener('submit', event => event.preventDefault())
      form().requestSubmit()
      await settle()
      expect(part<HTMLElement>('error').textContent).toBe('Enter a phone number.')
    })

    it('restores the default number and country on reset and respects a cancelled reset', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'phone', defaultValue: '+380671234567', onValueChange })
      await edit('+48 512', undefined, 'insertFromPaste')
      onValueChange.mockClear()
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(part('input').value).toBe('512')
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([part('input').value, part('country').textContent?.trim(), submitted()]).toEqual(['67 123 45 67', 'UA +380', '+380671234567'])
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it('excludes a disabled field and keeps a read-only value submitted but locked', async () => {
      const props = { name: 'phone', defaultValue: '+380671234567' }
      const field = await start({ ...props, disabled: true })
      expect([part('input').disabled, part<HTMLButtonElement>('country').disabled, submitted()]).toEqual([true, true, null])
      await field.update({ ...props, readOnly: true })
      await settle()
      expect([part('input').disabled, part('input').readOnly, part<HTMLButtonElement>('country').disabled, submitted()])
        .toEqual([false, true, true, '+380671234567'])
      await field.update(props)
      await settle()
      expect([part('input').readOnly, part<HTMLButtonElement>('country').disabled]).toEqual([false, false])
    })

    it('shows the application error and translated text', async () => {
      const labels = {
        country: 'Країна', noCountry: 'не вибрано', search: 'Пошук країни', countryRequired: 'Виберіть країну.',
        results: (count: number) => `Знайдено: ${count}`,
      }
      const field = await start({ label: 'Телефон', labels, locale: 'uk', countries: ['UA', 'PL'], errorMessage: 'Номер зайнятий' })
      expect(part('country').getAttribute('aria-label')).toBe('Країна: не вибрано')
      expect([part('search').getAttribute('aria-label'), part('popup').getAttribute('aria-label')]).toEqual(['Пошук країни', 'Країна'])
      expect([text(part('input').getAttribute('aria-describedby')), part('input').getAttribute('aria-invalid')]).toEqual(['Номер зайнятий', 'true'])
      await openList()
      expect(part<HTMLElement>('status').textContent).toBe('Знайдено: 2')
      await press(part('search'), 'Escape')
      await field.update({ label: 'Телефон', labels, locale: 'uk', countries: ['UA', 'PL'] })
      await edit('67')
      await leave()
      expect(part<HTMLElement>('error').textContent).toBe('Виберіть країну.')
    })

    it.runIf(controlled)('restores a number the owner rejects and follows the one it accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'phone', value: '+380671234567', onValueChange }
      const field = await start(props)
      await edit('67 123 45 6')
      await leave()
      expect(onValueChange.mock.calls).toEqual([['+38067123456']])
      expect([part('input').value, submitted()]).toEqual(['67 123 45 67', '+380671234567'])
      await field.update({ ...props, value: '+48512345678' })
      await settle()
      expect([part('input').value, part('country').textContent?.trim(), submitted()]).toEqual(['512 345 678', 'PL +48', '+48512345678'])
      await field.update({ ...props, value: '' })
      await settle()
      expect([part('input').value, part('country').textContent?.trim(), submitted()]).toEqual(['', 'PL +48', ''])
    })

    it('announces the first and the last country count while the user types quickly', async () => {
      await start({ label: 'Phone', locale: 'en' })
      await openList()
      const status = () => part<HTMLElement>('status').textContent
      const first = status()
      expect(first).toMatch(/countries available/)
      await search('p')
      await search('pol')
      await search('poland')
      expect([names(), status()]).toEqual([['Poland'], first])
      await vi.advanceTimersByTimeAsync(1000)
      await settle()
      expect(status()).toBe('1 country available.')
      // Closing is not a text to wait for.
      await search('po')
      await press(part('search'), 'Escape')
      expect(status()).toBe('')
      await vi.advanceTimersByTimeAsync(2000)
      await settle()
      expect(status()).toBe('')
    })
  })
}
