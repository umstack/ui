import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NaturalDateInputOptions } from '../src/natural-date-input.js'

export interface NaturalDateInputContractProps
  extends Omit<NaturalDateInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export interface NaturalDateInputHarness {
  /** Replace all component props on the mounted instance. */
  update(props: NaturalDateInputContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount NaturalDateInput inside a native form in `host`. Web Components have no controlled mode. */
export function naturalDateInputContract(
  name: string,
  mount: (host: HTMLElement, props: NaturalDateInputContractProps) => NaturalDateInputHarness | Promise<NaturalDateInputHarness>,
  { controlled = true } = {},
) {
  describe(`${name} NaturalDateInput`, () => {
    let host: HTMLElement
    let app: NaturalDateInputHarness | undefined

    const start = async (props: NaturalDateInputContractProps) => {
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
    const input = () => host.querySelector<HTMLInputElement>('.natural-date-input-field')!
    const preview = () => host.querySelector<HTMLElement>('.natural-date-input-preview')
    const acceptButton = () => host.querySelector<HTMLButtonElement>('[data-natural-date-accept]')
    const clearButton = () => host.querySelector<HTMLButtonElement>('[data-natural-date-clear]')
    const errorEl = () => host.querySelector<HTMLElement>('.natural-date-input-error')!
    const statusEl = () => host.querySelector<HTMLElement>('.natural-date-input-status')!
    const submitted = () => new FormData(form()).get('due')

    const typeText = async (value: string) => {
      const field = input()
      field.focus()
      field.value = value
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

    const press = async (key: string) => {
      input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await settle()
    }

    const base: NaturalDateInputContractProps = {
      name: 'due',
      locale: 'uk-UA',
      referenceDate: '2026-12-25',
      label: 'Deadline',
      placeholder: 'завтра, 15 січня…',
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

    it('shows a visible interpretation for Ukrainian and English phrases before accepting via Enter or button', async () => {
      const seen: unknown[] = []
      await start({ ...base, onValueChange: value => seen.push([value, submitted()]) })
      expect(input().labels?.[0]?.textContent?.trim()).toBe('Deadline')
      expect(submitted()).toBe('')

      await typeText('завтра')
      expect(preview()?.hidden).toBe(false)
      expect(preview()?.textContent).toContain('2026-12-26')
      // Not accepted yet: form value stays empty and callback has not fired.
      expect(submitted()).toBe('')
      expect(seen).toEqual([])

      await press('Enter')
      expect(submitted()).toBe('2026-12-26')
      expect(preview()).toBeNull()
      expect(seen).toEqual([['2026-12-26', '2026-12-26']])
      expect(statusEl().textContent).toContain('2026')

      await typeText('15 січня')
      expect(preview()?.textContent).toContain('2026-01-15')
      expect(submitted()).toBe('2026-12-26')
      acceptButton()!.click()
      await settle()
      expect(submitted()).toBe('2026-01-15')
      expect(seen).toEqual([['2026-12-26', '2026-12-26'], ['2026-01-15', '2026-01-15']])
    })

    it('supports English phrases, Escape to cancel draft, clearable button, and form reset', async () => {
      const onValueChange = vi.fn()
      await start({ ...base, locale: 'en-US', defaultValue: '2026-12-25', clearable: true, onValueChange })
      expect(submitted()).toBe('2026-12-25')

      await typeText('tomorrow')
      expect(preview()?.textContent).toContain('2026-12-26')
      await press('Escape')
      expect(preview()).toBeNull()
      expect(submitted()).toBe('2026-12-25')

      clearButton()!.click()
      await settle()
      expect(submitted()).toBe('')
      expect(onValueChange).toHaveBeenCalledWith('')

      await typeText('yesterday')
      await press('Enter')
      expect(submitted()).toBe('2026-12-24')

      form().reset()
      await settle()
      expect(submitted()).toBe('2026-12-25')
    })

    it('blocks acceptance for out-of-range dates and validates invalid or required fields', async () => {
      await start({ ...base, required: true, min: '2026-12-27' })
      expect(form().checkValidity()).toBe(false)

      await typeText('завтра')
      expect(preview()?.textContent).toContain('2026-12-26')
      expect(acceptButton()?.disabled).toBe(true)
      await press('Enter')
      expect(submitted()).toBe('')
      expect(errorEl().hidden).toBe(false)

      await typeText('not a date')
      expect(preview()).toBeNull()
      // Half-typed text is not an error until the user leaves the field.
      expect(errorEl().hidden).toBe(true)
      input().blur()
      await settle()
      expect(errorEl().hidden).toBe(false)
      expect(input().getAttribute('aria-invalid')).toBe('true')
    })

    it('passes its texts, limits and year rule through to the field', async () => {
      await start({
        ...base,
        preferFuture: true,
        description: 'Lecture day',
        errorMessage: 'Taken',
        isDateUnavailable: iso => iso === '2027-01-15',
        labels: { accept: 'Прийняти', interpreted: formatted => `Розпізнано: ${formatted}`, unavailable: 'Зайнято' },
      })
      await typeText('15 січня')
      expect(preview()?.textContent).toContain('2027-01-15')
      expect(preview()?.textContent).toContain('Розпізнано: ')
      expect(preview()?.textContent).toContain('Зайнято')
      expect(acceptButton()?.textContent?.trim()).toBe('Прийняти')
      const described = (input().getAttribute('aria-describedby') ?? '').split(' ')
        .map(id => host.querySelector(`[id="${id}"]`)?.textContent?.trim())
      expect(described).toHaveLength(3)
      expect(described).toContain('Lecture day')
      expect(described).toContain('Taken')
    })

    it('announces the interpretation in a live region that is always on the page', async () => {
      await start(base)
      const region = statusEl()
      expect(region.getAttribute('role')).toBe('status')
      await typeText('завтра')
      expect(statusEl()).toBe(region)
      expect(region.textContent).toContain('2026')
      // A live region that contains the button would repeat it with every change.
      expect(acceptButton()!.closest('[role="status"], [aria-live]')).toBeNull()
    })

    it('speaks the newest interpretation once a second while typing, and an accepted date at once', async () => {
      await start({ ...base, labels: { interpreted: (_, iso) => iso, hint: 'Enter', accepted: (_, iso) => `Accepted ${iso}` } })
      await typeText('26.12.2026')
      expect(statusEl().textContent).toBe('2026-12-26. Enter')
      await typeText('27.12.2026')
      await typeText('28.12.2026')
      expect([statusEl().textContent, preview()!.textContent]).toEqual(['2026-12-26. Enter', expect.stringContaining('2026-12-28')])
      await vi.advanceTimersByTimeAsync(1000)
      await settle()
      expect(statusEl().textContent).toBe('2026-12-28. Enter')
      await typeText('29.12.2026')
      await press('Enter')
      expect(statusEl().textContent).toBe('Accepted 2026-12-29')
    })

    it('stops Enter from submitting text it does not understand, and Escape brings the date back', async () => {
      await start({ ...base, defaultValue: '2026-12-25', validationBehavior: 'aria' })
      const shown = input().value
      await typeText('someday')
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input().dispatchEvent(enter)
      await settle()
      expect(enter.defaultPrevented).toBe(true)
      expect(errorEl().hidden).toBe(false)
      expect(input().value).toBe('someday')

      await press('Escape')
      expect(input().value).toBe(shown)
      expect(errorEl().hidden).toBe(true)

      const submit = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input().dispatchEvent(submit)
      expect(submit.defaultPrevented).toBe(false)
    })

    it('respects disabled and readOnly states', async () => {
      await start({ ...base, defaultValue: '2026-12-25', disabled: true, clearable: true })
      expect(input().disabled).toBe(true)
      expect(clearButton()).toBeNull()
      expect(submitted()).toBeNull()

      await app!.update({ ...base, defaultValue: '2026-12-25', readOnly: true, clearable: true })
      await settle()
      expect(input().readOnly).toBe(true)
      expect(clearButton()).toBeNull()
    })

    if (controlled) {
      it('keeps controlled ownership until the owner updates value', async () => {
        const requested: string[] = []
        const props: NaturalDateInputContractProps = {
          ...base,
          value: '2026-12-25',
          onValueChange: next => requested.push(next),
        }
        await start(props)
        await typeText('завтра')
        await press('Enter')
        expect(requested).toEqual(['2026-12-26'])
        expect(submitted()).toBe('2026-12-25')

        await app!.update({ ...props, value: '2026-12-26' })
        await settle()
        expect(submitted()).toBe('2026-12-26')
        expect(preview()).toBeNull()
      })
    }
  })
}
