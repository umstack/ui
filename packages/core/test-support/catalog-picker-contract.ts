import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CatalogPickerOptions } from '../src/catalog-picker.js'

export type CatalogPickerContractProps<TOptions extends CatalogPickerOptions = CatalogPickerOptions> = Partial<TOptions> & {
  name?: string
  onValueChange?: (value: string) => void
}

export interface CatalogPickerMount<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  update: (next: CatalogPickerContractProps<TOptions>) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface CatalogPickerDomainSpec<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  componentName: string
  prefix: string
  initialValue: string
  pickValue: string
  searchQuery: string
  expectedLabelFragment: string
  extraProps?: Partial<TOptions>
  controlled?: boolean
}

/** Shared cross-adapter behavioral contract for CountryPicker, LanguagePicker, TimeZonePicker, and CurrencyPicker. */
export function runCatalogPickerContract<TOptions extends CatalogPickerOptions>(
  adapter: string,
  spec: CatalogPickerDomainSpec<TOptions>,
  mount: (host: HTMLElement, initial: CatalogPickerContractProps<TOptions>) => CatalogPickerMount<TOptions> | Promise<CatalogPickerMount<TOptions>>,
): void {
  const { prefix } = spec
  const q = <T extends HTMLElement = HTMLElement>(host: HTMLElement, part: string) =>
    host.querySelector<T>(`.${prefix}-${part}`)!

  describe(`${adapter} ${spec.componentName} contract`, () => {
    let view: CatalogPickerMount<TOptions> | undefined

    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    it('opens, searches, selects by keyboard, announces results, and submits via native FormData', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      const onValueChange = vi.fn()
      view = await mount(host, {
        ...spec.extraProps,
        label: spec.componentName,
        name: 'picked',
        clearable: true,
        onValueChange,
      } as unknown as CatalogPickerContractProps<TOptions>)

      const form = host.querySelector('form')!
      const trigger = q<HTMLButtonElement>(host, 'trigger')
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(new FormData(form).get('picked')).toBe('')

      trigger.focus()
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      const search = q<HTMLInputElement>(host, 'search')
      search.value = spec.searchQuery
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      expect(q(host, 'status').textContent).toBeTruthy()
      const options = [...host.querySelectorAll<HTMLElement>(`.${prefix}-option`)]
      expect(options.some(option => option.dataset.value === spec.pickValue)).toBe(true)

      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(new FormData(form).get('picked')).toBe(spec.pickValue)
      expect(trigger.textContent).toContain(spec.expectedLabelFragment)
      expect(onValueChange).toHaveBeenCalledWith(spec.pickValue)

      // Clear button resets value to empty string.
      const clear = q<HTMLButtonElement>(host, 'clear')
      clear.click()
      await view.flush()
      expect(new FormData(form).get('picked')).toBe('')
      expect(onValueChange).toHaveBeenLastCalledWith('')
    })

    it('closes on Escape without changing value, supports pointer click selection, and resets with the form', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      view = await mount(host, {
        ...spec.extraProps,
        label: spec.componentName,
        name: 'picked',
        defaultValue: spec.initialValue,
      } as unknown as CatalogPickerContractProps<TOptions>)

      const form = host.querySelector('form')!
      const trigger = q<HTMLButtonElement>(host, 'trigger')
      expect(new FormData(form).get('picked')).toBe(spec.initialValue)

      trigger.click()
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      q<HTMLInputElement>(host, 'search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(new FormData(form).get('picked')).toBe(spec.initialValue)

      // Pointer selection.
      trigger.click()
      await view.flush()
      const target = host.querySelector<HTMLElement>(`.${prefix}-option[data-value="${spec.pickValue}"]`)!
      target.click()
      await view.flush()
      expect(new FormData(form).get('picked')).toBe(spec.pickValue)

      // Form reset restores defaultValue.
      vi.useFakeTimers()
      try {
        form.reset()
        vi.runAllTimers()
      } finally {
        vi.useRealTimers()
      }
      await view.flush()
      expect(new FormData(form).get('picked')).toBe(spec.initialValue)
    })

    it('enforces required validation, disabled, and readOnly guards', async () => {
      const host = document.createElement('div')
      document.body.append(host)
      view = await mount(host, {
        ...spec.extraProps,
        label: spec.componentName,
        name: 'picked',
        required: true,
      } as unknown as CatalogPickerContractProps<TOptions>)

      const form = host.querySelector('form')!
      expect(form.checkValidity()).toBe(false)
      q<HTMLInputElement>(host, 'value').dispatchEvent(new Event('invalid', { bubbles: false }))
      await view.flush()
      expect(q(host, 'error').textContent?.trim()).not.toBe('')

      await view.destroy()
      host.replaceChildren()
      view = await mount(host, {
        ...spec.extraProps,
        label: spec.componentName,
        name: 'picked',
        defaultValue: spec.initialValue,
        readOnly: true,
      } as unknown as CatalogPickerContractProps<TOptions>)
      const lockedForm = host.querySelector('form')!
      const trigger = q<HTMLButtonElement>(host, 'trigger')
      trigger.click()
      await view.flush()
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(new FormData(lockedForm).get('picked')).toBe(spec.initialValue)

      await view.update({
        ...spec.extraProps,
        label: spec.componentName,
        name: 'picked',
        defaultValue: spec.initialValue,
        disabled: true,
      } as unknown as CatalogPickerContractProps<TOptions>)
      expect(new FormData(lockedForm).get('picked')).toBeNull()
    })

    if (spec.controlled !== false) {
      it('respects controlled value ownership when the owner rejects a change', async () => {
        const host = document.createElement('div')
        document.body.append(host)
        const onValueChange = vi.fn()
        view = await mount(host, {
          ...spec.extraProps,
          label: spec.componentName,
          name: 'picked',
          value: spec.initialValue,
          onValueChange,
        } as unknown as CatalogPickerContractProps<TOptions>)

        const form = host.querySelector('form')!
        q<HTMLButtonElement>(host, 'trigger').click()
        await view.flush()
        host.querySelector<HTMLElement>(`.${prefix}-option[data-value="${spec.pickValue}"]`)!.click()
        await view.flush()

        expect(onValueChange).toHaveBeenCalledWith(spec.pickValue)
        expect(new FormData(form).get('picked')).toBe(spec.initialValue)
      })
    }
  })
}
