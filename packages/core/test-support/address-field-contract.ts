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
    const settle = async () => {
      await app!.flush()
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
  })
}
