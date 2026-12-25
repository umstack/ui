import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AddressFieldOptions, AddressValue } from '../src/address-field.js'

export interface AddressFieldContractProps
  extends Omit<AddressFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: AddressValue) => void
}

export interface AddressFieldHarness {
  update(props: AddressFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function addressFieldContract(
  name: string,
  mount: (host: HTMLElement, props: AddressFieldContractProps) => AddressFieldHarness | Promise<AddressFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} AddressField`, () => {
    let host: HTMLElement
    let app: AddressFieldHarness | undefined

    const start = async (props: AddressFieldContractProps) => {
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
    const part = (key: keyof AddressValue) =>
      host.querySelector<HTMLInputElement>(`.address-field-input[data-address-part="${key}"]`)!
    const typePart = async (key: keyof AddressValue, value: string) => {
      part(key).value = value
      part(key).dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: AddressFieldContractProps) => {
      let current: AddressFieldContractProps = {
        ...props,
        onValueChange: (value: AddressValue) => {
          props.onValueChange?.(value)
          current = { ...current, value }
          answer = () => app!.update(current)
        },
      }
      await start(current)
      await settle()
      return {
        update: async (next: Partial<AddressFieldContractProps>) => {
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

    it('applies standard autocomplete attributes, validates postcode, submits FormData, and resets', async () => {
      await start({ name: 'addr', label: 'Delivery address', required: true })
      expect([
        part('region').getAttribute('autocomplete'),
        part('city').getAttribute('autocomplete'),
        part('street').getAttribute('autocomplete'),
        part('building').getAttribute('autocomplete'),
        part('postcode').getAttribute('autocomplete'),
      ]).toEqual(['address-level1', 'address-level2', 'address-line1', 'address-line2', 'postal-code'])

      await typePart('region', 'Київська')
      await typePart('city', 'Київ')
      await typePart('street', 'Хрещатик')
      await typePart('building', '22')
      await typePart('postcode', '123')
      expect(form().checkValidity()).toBe(false)

      await typePart('postcode', '01001')
      expect(form().checkValidity()).toBe(true)
      const data = new FormData(form())
      expect([data.get('addr[region]'), data.get('addr[city]'), data.get('addr[postcode]')])
        .toEqual(['Київська', 'Київ', '01001'])

      form().reset()
      await settle()
      expect(part('city').value).toBe('')
    })

    it.runIf(controlled)('respects controlled address value', async () => {
      const onValueChange = vi.fn()
      const props: AddressFieldContractProps = {
        name: 'addr',
        value: { region: 'Львівська', city: 'Львів', street: 'Свободи', building: '1', postcode: '79000' },
        onValueChange,
      }
      const view = await start(props)
      await typePart('city', 'Дрогобич')
      expect(onValueChange).toHaveBeenCalledWith({
        region: 'Львівська', city: 'Дрогобич', street: 'Свободи', building: '1', postcode: '79000',
      })
      expect(part('city').value).toBe('Львів')

      await view.update({ ...props, value: { ...props.value!, city: 'Дрогобич' } })
      await settle()
      expect(part('city').value).toBe('Дрогобич')
    })

    it('accepts a foreign postcode, survives a slow pattern, and links the error to the wrong part', async () => {
      const view = await start({ name: 'addr', label: 'Address', postcodePattern: '[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}' })
      expect(part('postcode').inputMode).toBe('text')
      await typePart('postcode', 'SW1A 1AA')
      expect(form().checkValidity()).toBe(true)
      await typePart('postcode', 'SW1A 1AA and more')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('postcode').getAttribute('aria-invalid')).toBe('true')
      expect(part('city').hasAttribute('aria-invalid')).toBe(false)
      const error = document.getElementById(part('postcode').getAttribute('aria-describedby')!)!.textContent
      expect(error).toBeTruthy()
      expect(error).not.toContain('5')

      await view.update({ name: 'addr', label: 'Address', postcodePattern: '(a+)+' })
      const started = performance.now()
      await typePart('postcode', `${'a'.repeat(34)}!`)
      expect(form().checkValidity()).toBe(false)
      expect(performance.now() - started).toBeLessThan(1000)
    })

    it('does not take spaces for an answer', async () => {
      await start({ name: 'addr', label: 'Address', required: true })
      for (const key of ['region', 'city', 'street', 'building'] as const) await typePart(key, key === 'street' ? '   ' : 'x')
      await typePart('postcode', '01001')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('street').getAttribute('aria-invalid')).toBe('true')
    })

    it.runIf(controlled)('keeps the caret while a controlled owner accepts every key', async () => {
      await startOwned({ name: 'addr', label: 'Address', value: { city: 'Киї' } })
      const field = part('city')
      field.focus()
      field.value = 'Кииї'
      field.setSelectionRange(2, 2)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([field.value, field.selectionStart, part('city') === field]).toEqual(['Кииї', 2, true])
    })
  })
}
