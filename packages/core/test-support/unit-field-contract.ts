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
    const input = () => host.querySelector<HTMLInputElement>('.unit-field-input')!
    const select = () => host.querySelector<HTMLSelectElement>('.unit-field-select')!

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: UnitFieldContractProps) => {
      let current: UnitFieldContractProps = {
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
        update: async (next: Partial<UnitFieldContractProps>) => {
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

    it.runIf(controlled)('keeps the typed text and the caret while a controlled owner accepts every key', async () => {
      const onValueChange = vi.fn()
      await startOwned({ name: 'w', label: 'Weight', unit: 'kg', locale: 'en', value: '', onValueChange })
      const field = input()
      field.focus()
      for (const text of ['5', '5.', '5.2']) {
        field.value = text
        field.dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
        expect(input().value).toBe(text)
      }
      expect(onValueChange.mock.calls).toEqual([['5'], ['5.2']])
      expect(document.activeElement).toBe(input())
      expect(input()).toBe(field)

      field.value = '5.72'
      field.setSelectionRange(3, 3)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([field.value, field.selectionStart]).toEqual(['5.72', 3])
      expect(new FormData(form()).get('w')).toBe('5.72')
    })

    it('keeps every digit, and shows what it read once the edit ends', async () => {
      const props: UnitFieldContractProps = { name: 'w', label: 'Weight', unit: 'kg' }
      const view = await start({ ...props, locale: 'uk' })
      const enter = async (text: string) => {
        input().value = text
        input().dispatchEvent(new Event('input', { bubbles: true }))
        input().dispatchEvent(new Event('change', { bubbles: true }))
        await settle()
        return [input().value, new FormData(form()).get('w')]
      }
      expect(await enter('0.12345678901234567890123')).toEqual(['0,12345678901234567890123', '0.12345678901234567890123'])
      expect(await enter('1000000000000000000000000')).toEqual(['1000000000000000000000000', '1000000000000000000000000'])
      // The same text is a decimal in Ukrainian and one thousand two hundred thirty-four in English.
      expect(await enter('1,234')).toEqual(['1,234', '1.234'])
      await view.update({ ...props, locale: 'en' })
      expect(await enter('1,234')).toEqual(['1234', '1234'])
      expect(await enter('1.234')).toEqual(['1.234', '1.234'])
    })

    it('keeps the number when the unit changes and applies the limits of the new unit', async () => {
      const onValueChange = vi.fn()
      const units = [
        { value: 'kg', symbol: 'kg', label: 'kilograms', max: '30' },
        { value: 'g', symbol: 'g', label: 'grams', max: '30000' },
      ]
      await start({ name: 'w', unitName: 'unit', label: 'Weight', units, locale: 'en', defaultValue: '500', defaultUnit: 'g', onValueChange })
      expect(form().checkValidity()).toBe(true)
      select().value = 'kg'
      select().dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      const data = new FormData(form())
      expect([data.get('w'), data.get('unit')]).toEqual(['500', 'kg'])
      expect(onValueChange).not.toHaveBeenCalled()
      expect(form().checkValidity()).toBe(false)
      expect(host.querySelector('.unit-field-error')?.textContent).toContain('30 kg')
    })
  })
}
