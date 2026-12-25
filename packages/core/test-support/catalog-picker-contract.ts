import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CatalogPickerOptions } from '../src/catalog-picker.js'
import { mockPopover } from './popover.js'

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
  /** A stored value that the list does not offer, and the text to show for it. */
  unlisted: [value: string, text: string]
  /** The search query typed with the wrong keyboard layout. */
  wrongLayoutQuery: string
  controlled?: boolean
}

/** Shared cross-adapter behavioral contract for CountryPicker, LanguagePicker, TimeZonePicker, and CurrencyPicker. */
export function runCatalogPickerContract<TOptions extends CatalogPickerOptions>(
  adapter: string,
  spec: CatalogPickerDomainSpec<TOptions>,
  mount: (host: HTMLElement, initial: CatalogPickerContractProps<TOptions>) => CatalogPickerMount<TOptions> | Promise<CatalogPickerMount<TOptions>>,
): void {
  const prefix = 'catalog-picker'
  const q = <T extends HTMLElement = HTMLElement>(host: HTMLElement, part: string) =>
    host.querySelector<T>(`.${prefix}-${part}`)!

  describe(`${adapter} ${spec.componentName} contract`, () => {
    let view: CatalogPickerMount<TOptions> | undefined
    let restorePopover: () => void

    beforeEach(() => { restorePopover = mockPopover() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      restorePopover()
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

    const start = async (props: Partial<CatalogPickerContractProps<TOptions>> = {}) => {
      const host = document.createElement('div')
      document.body.append(host)
      const all = { ...spec.extraProps, label: spec.componentName, name: 'picked', ...props } as unknown as CatalogPickerContractProps<TOptions>
      view = await mount(host, all)
      await view.flush()
      const type = async (text: string) => {
        const search = q<HTMLInputElement>(host, 'search')
        search.value = text
        search.dispatchEvent(new Event('input', { bubbles: true }))
        await view!.flush()
      }
      const press = async (target: HTMLElement, key: string) => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
        await view!.flush()
      }
      const active = () => {
        const id = q(host, 'search').getAttribute('aria-activedescendant')
        return id === null ? undefined : document.getElementById(id)?.dataset.value
      }
      return { host, all, type, press, active, form: host.querySelector('form')!, trigger: q<HTMLButtonElement>(host, 'trigger') }
    }

    it('shows and submits a stored value that the list does not offer', async () => {
      const [value, text] = spec.unlisted
      const { host, form, trigger } = await start({ defaultValue: value, required: true } as Partial<CatalogPickerContractProps<TOptions>>)
      expect(q(host, 'trigger-main').textContent).toContain(text)
      expect(trigger.dataset.empty).toBeUndefined()
      expect(new FormData(form).get('picked')).toBe(value)
      expect(form.checkValidity()).toBe(true)
      trigger.click()
      await view!.flush()
      expect(host.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    })

    it('makes the best match active, finds it in the wrong keyboard layout, and keeps the search inside', async () => {
      const { host, all, type, active, press, form, trigger } = await start({ defaultValue: spec.initialValue } as Partial<CatalogPickerContractProps<TOptions>>)
      const outside = vi.fn()
      form.addEventListener('input', outside)
      form.addEventListener('change', outside)
      expect(all.label).toBe(spec.componentName)
      trigger.click()
      await view!.flush()
      expect(document.activeElement).toBe(q(host, 'search'))
      expect(active()).toBe(spec.initialValue)
      for (const query of [spec.searchQuery, spec.wrongLayoutQuery]) {
        await type(query)
        expect(active(), query).toBe(spec.pickValue)
      }
      await type('')
      expect(active()).toBe(spec.initialValue)
      q(host, 'search').dispatchEvent(new Event('change', { bubbles: true }))
      await press(q(host, 'search'), 'Escape')
      expect(outside).not.toHaveBeenCalled()
      expect(document.activeElement).toBe(trigger)
    })

    it('tells assistive technology its state, and sends focus from the form input to the trigger', async () => {
      const { host, all, form, trigger } = await start({ required: true } as Partial<CatalogPickerContractProps<TOptions>>)
      expect(trigger.getAttribute('role')).toBe('combobox')
      expect(trigger.getAttribute('aria-required')).toBe('true')
      expect(document.getElementById(trigger.getAttribute('aria-labelledby')!)!.textContent).toBe(spec.componentName)
      expect(q(host, 'popup').getAttribute('aria-label')).toBe(spec.componentName)

      const other = document.createElement('input')
      form.prepend(other)
      other.focus()
      expect(form.checkValidity()).toBe(false)
      await view!.flush()
      expect(document.activeElement).toBe(other)
      expect(trigger.getAttribute('aria-invalid')).toBe('true')
      expect(trigger.getAttribute('aria-describedby')).toBe(q(host, 'error').id)
      q(host, 'value').focus()
      expect(document.activeElement).toBe(trigger)

      // A field that nobody can edit is not checked, but it can still be reached and read.
      await view!.update({ ...all, readOnly: true })
      await view!.flush()
      expect(form.checkValidity()).toBe(true)
      expect(trigger.disabled).toBe(false)
      expect(trigger.getAttribute('aria-readonly')).toBe('true')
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
