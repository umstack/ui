import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ColorPickerOptions } from '../src/color-picker.js'

export interface ColorPickerContractProps extends Omit<ColorPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export interface ColorPickerHarness {
  /** Replace all component props on the mounted instance. */
  update(props: ColorPickerContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount ColorPicker inside a native form in `host`. Web Components have no controlled mode. */
export function colorPickerContract(
  name: string,
  mount: (host: HTMLElement, props: ColorPickerContractProps) => ColorPickerHarness | Promise<ColorPickerHarness>,
  { controlled = true } = {},
) {
  describe(`${name} ColorPicker`, () => {
    let host: HTMLElement
    let app: ColorPickerHarness | undefined
    const start = async (props: ColorPickerContractProps) => {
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
    const part = <T extends HTMLElement = HTMLInputElement>(value: string) => host.querySelector<T>(`.color-picker-${value}`)!
    const swatches = () => [...host.querySelectorAll<HTMLButtonElement>('.color-picker-swatch')]
    const submitted = () => new FormData(form()).get('accent')
    const text = (id: string | null) => id && document.getElementById(id)?.textContent
    const fire = async (control: HTMLInputElement, value: string, ...events: string[]) => {
      control.focus()
      control.value = value
      for (const event of events) control.dispatchEvent(new Event(event, { bubbles: true }))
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

    it('names every native control and speaks the current color', async () => {
      await start({
        label: 'Accent', description: 'Used for links', name: 'accent', placeholder: '#rrggbb', alpha: true,
        defaultValue: '#006FEE80', swatches: [{ value: '#006fee80', label: 'Brand blue' }, '#ff0000'],
      })
      const input = part('input')
      expect([input.type, input.value, input.placeholder]).toEqual(['text', '#006fee80', '#rrggbb'])
      expect(input.labels?.[0]?.textContent?.trim()).toBe('Accent')
      expect(text(input.getAttribute('aria-describedby'))).toBe('Used for links')
      const group = host.querySelector('.color-picker')!
      expect([group.getAttribute('role'), text(group.getAttribute('aria-labelledby'))?.trim()]).toEqual(['group', 'Accent'])
      expect([part('native').type, part('native').value]).toEqual(['color', '#006fee'])
      expect(part('native').getAttribute('aria-label')).toBe('Accent: Choose color, Brand blue, #006fee, Opacity 50%')
      expect([part('range').type, part('range').value, part('range').getAttribute('aria-valuetext')]).toEqual(['range', '50', '50%'])
      expect(part('range').labels?.[0]?.textContent).toContain('Opacity')
      expect(swatches().map(swatch => [swatch.type, swatch.getAttribute('aria-label'), swatch.getAttribute('aria-pressed')]))
        .toEqual([['button', 'Brand blue', 'true'], ['button', '#ff0000', 'false']])
      expect(submitted()).toBe('#006fee80')
    })

    it('leaves typed text alone, submits its canonical color, and tidies the text when the edit ends', async () => {
      const values: unknown[] = []
      await start({ name: 'accent', onValueChange: value => values.push([value, submitted()]) })
      expect(part('input').getAttribute('aria-label')).toBe('Color')
      await fire(part('input'), 'Red', 'input')
      expect([part('input').value, submitted()]).toEqual(['Red', '#ff0000'])
      expect(part('native').value).toBe('#ff0000')
      expect(part<HTMLElement>('status').textContent).toBe('')
      await fire(part('input'), 'Red', 'change')
      expect(part('input').value).toBe('#ff0000')
      expect(part<HTMLElement>('status').textContent).toBe('#ff0000')
      expect(document.activeElement).toBe(part('input'))
      await fire(part('input'), '', 'input', 'change')
      expect(part<HTMLElement>('status').textContent).toBe('No color')
      // Native form values are ready before the callback runs.
      expect(values).toEqual([['#ff0000', '#ff0000'], ['', '']])
    })

    it('keeps an invalid typed value, explains it, and blocks submission until it is corrected', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'accent', label: 'Accent', defaultValue: '#00ff00', onValueChange })
      const input = part('input')
      await fire(input, 'gren', 'input')
      expect(input.getAttribute('aria-invalid')).not.toBe('true')
      expect(form().checkValidity()).toBe(false)
      await fire(input, 'gren', 'change')
      expect([input.value, submitted(), input.getAttribute('aria-invalid')]).toEqual(['gren', '', 'true'])
      expect(text(input.getAttribute('aria-describedby'))).toBe('Enter a color such as #006fee.')
      expect(part<HTMLElement>('error').hidden).toBe(false)
      expect(onValueChange).not.toHaveBeenCalled()
      await fire(input, 'green', 'input')
      expect(form().checkValidity()).toBe(true)
      expect([submitted(), input.getAttribute('aria-describedby'), part<HTMLElement>('error').hidden]).toEqual(['#008000', null, true])
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('#008000')
    })

    it('changes hue with the native picker and transparency with the slider', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'accent', alpha: true, defaultValue: '#ff0000', onValueChange })
      await fire(part('range'), '50', 'input', 'change')
      expect([submitted(), part('range').getAttribute('aria-valuetext')]).toEqual(['#ff000080', '50%'])
      await fire(part('native'), '#0000ff', 'input', 'change')
      expect([submitted(), part('input').value, part('range').value]).toEqual(['#0000ff80', '#0000ff80', '50'])
      expect(part<HTMLElement>('status').textContent).toBe('#0000ff, Opacity 50%')
      expect(onValueChange.mock.calls).toEqual([['#ff000080'], ['#0000ff80']])
    })

    it('selects a swatch and reports each change once', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'accent', swatches: [{ value: 'blue', label: 'Ocean' }, 'red'], onValueChange })
      swatches()[0]!.click()
      await settle()
      swatches()[0]!.click()
      await settle()
      expect(swatches().map(swatch => swatch.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
      expect([submitted(), part('input').value]).toEqual(['#0000ff', '#0000ff'])
      expect(part<HTMLElement>('status').textContent).toBe('Ocean, #0000ff')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('#0000ff')
    })

    it('requires a color and shows the message after a rejected submission', async () => {
      await start({ name: 'accent', label: 'Accent', required: true })
      expect([part('input').required, part<HTMLElement>('error').hidden]).toEqual([true, true])
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part<HTMLElement>('error').textContent).toBe('Choose a color.')
      await fire(part('native'), '#123456', 'input', 'change')
      expect([form().checkValidity(), submitted()]).toEqual([true, '#123456'])
    })

    it('restores the default on reset without a change callback and respects a cancelled reset', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'accent', defaultValue: '#ff0000', onValueChange })
      const cancel = (event: Event) => event.preventDefault()
      await fire(part('input'), 'nonsense', 'input', 'change')
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(part('input').value).toBe('nonsense')
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([part('input').value, part('native').value, submitted()]).toEqual(['#ff0000', '#ff0000', '#ff0000'])
      expect([part('input').hasAttribute('aria-describedby'), form().checkValidity()]).toEqual([false, true])
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it('excludes a disabled field and keeps a read-only value submitted but locked', async () => {
      const props = { name: 'accent', alpha: true, defaultValue: '#ff0000', swatches: ['blue'] }
      const choices = () => [part('native').disabled, part('range').disabled, swatches()[0]!.disabled]
      const picker = await start({ ...props, disabled: true })
      expect([part('input').disabled, ...choices(), submitted()]).toEqual([true, true, true, true, null])
      await picker.update({ ...props, readOnly: true })
      await settle()
      expect([part('input').disabled, part('input').readOnly, ...choices(), submitted()]).toEqual([false, true, true, true, true, '#ff0000'])
      await picker.update(props)
      await settle()
      expect([part('input').readOnly, ...choices()]).toEqual([false, false, false, false])
    })

    it('uses ARIA validation in a novalidate form', async () => {
      await start({ name: 'accent', required: true })
      form().noValidate = true
      await settle()
      expect([part('input').required, part('input').getAttribute('aria-required')]).toEqual([false, 'true'])
      expect(part<HTMLElement>('error').textContent).toBe('Choose a color.')
      expect(form().checkValidity()).toBe(true)
    })

    it('shows the application error and translated text', async () => {
      const labels = { picker: 'Обрати колір', opacity: 'Непрозорість', swatches: 'Зразки', empty: 'Без кольору' }
      await start({ label: 'Акцент', alpha: true, swatches: ['red'], labels, errorMessage: 'Колір зайнятий' })
      expect(part('native').getAttribute('aria-label')).toBe('Акцент: Обрати колір, Без кольору')
      expect(part('range').labels?.[0]?.textContent).toContain('Непрозорість')
      expect(part<HTMLElement>('swatches').getAttribute('aria-label')).toBe('Зразки')
      expect([text(part('input').getAttribute('aria-describedby')), part('input').getAttribute('aria-invalid')]).toEqual(['Колір зайнятий', 'true'])
    })

    it.runIf(controlled)('restores a color the owner rejects and follows the one it accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'accent', value: '#ff0000', swatches: ['blue'], onValueChange }
      const picker = await start(props)
      swatches()[0]!.click()
      await settle()
      await fire(part('native'), '#00ff00', 'input', 'change')
      await fire(part('input'), 'lime', 'input', 'change')
      expect(onValueChange.mock.calls).toEqual([['#0000ff'], ['#00ff00'], ['#00ff00']])
      expect([part('input').value, part('native').value, submitted()]).toEqual(['#ff0000', '#ff0000', '#ff0000'])
      expect([swatches()[0]!.getAttribute('aria-pressed'), part<HTMLElement>('status').textContent]).toEqual(['false', ''])
      await picker.update({ ...props, value: '#0000ff' })
      await settle()
      expect([part('input').value, part('native').value, submitted()]).toEqual(['#0000ff', '#0000ff', '#0000ff'])
      expect(swatches()[0]!.getAttribute('aria-pressed')).toBe('true')
    })
  })
}
