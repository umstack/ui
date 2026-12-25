import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UnitFieldOptions } from '../src/unit-field.js'

export interface UnitFieldContractProps
  extends Omit<UnitFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  unitName?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onUnitChange?: (unit: string) => void
}

export interface UnitFieldHarness {
  update(props: UnitFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function unitFieldContract(
  name: string,
  mount: (host: HTMLElement, props: UnitFieldContractProps) => UnitFieldHarness | Promise<UnitFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} UnitField`, () => {
    let host: HTMLElement
    let app: UnitFieldHarness | undefined

    const start = async (props: UnitFieldContractProps) => {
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
    const input = () => host.querySelector<HTMLInputElement>('.unit-field-input')!
    const select = () => host.querySelector<HTMLSelectElement>('.unit-field-select')!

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

    it('reads the fixed unit with the value via aria-describedby and submits canonical value + unit', async () => {
      await start({ name: 'area', unitName: 'areaUnit', label: 'Room area', unit: 'm2', unitSymbol: 'm²', unitLabel: 'square metres', required: true })
      const describedText = (input().getAttribute('aria-describedby') ?? '')
        .split(' ').map(id => document.getElementById(id)?.textContent?.trim()).join(' ')
      expect(describedText).toContain('square metres')

      input().value = '24,5'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      const data = new FormData(form())
      expect([data.get('area'), data.get('areaUnit')]).toEqual(['24.5', 'm2'])
      expect(form().checkValidity()).toBe(true)

      form().reset()
      await settle()
      expect(input().value).toBe('')
    })

    it('supports selectable units, validation, and disabled state', async () => {
      const units = [
        { value: 'kg', symbol: 'kg', label: 'kilograms' },
        { value: 'l', symbol: 'L', label: 'litres' },
      ]
      const view = await start({ name: 'qty', unitName: 'unit', label: 'Quantity', units, defaultValue: '10', max: 50 })
      select().value = 'l'
      select().dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(new FormData(form()).get('unit')).toBe('l')

      input().value = '100'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(form().checkValidity()).toBe(false)

      await view.update({ name: 'qty', unitName: 'unit', label: 'Quantity', units, defaultValue: '10', disabled: true })
      await settle()
      expect(new FormData(form()).get('qty')).toBeNull()
    })

    it.runIf(controlled)('respects controlled value and unit', async () => {
      const onValueChange = vi.fn()
      const props: UnitFieldContractProps = { name: 'w', label: 'Weight', unit: 'kg', value: '5', onValueChange }
      const view = await start(props)
      input().value = '8'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenCalledWith('8')
      expect(input().value).toBe('5')

      await view.update({ ...props, value: '8' })
      await settle()
      expect(input().value).toBe('8')
    })
  })
}
