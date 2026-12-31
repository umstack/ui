import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SlugFieldOptions } from '../src/slug-field.js'

export interface SlugFieldContractProps
  extends Omit<SlugFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export interface SlugFieldHarness {
  update(props: SlugFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function slugFieldContract(
  name: string,
  mount: (host: HTMLElement, props: SlugFieldContractProps) => SlugFieldHarness | Promise<SlugFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} SlugField`, () => {
    let host: HTMLElement
    let app: SlugFieldHarness | undefined

    const start = async (props: SlugFieldContractProps) => {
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
    const input = () => host.querySelector<HTMLInputElement>('.slug-field-input')!

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: SlugFieldContractProps) => {
      let current: SlugFieldContractProps = {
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
        update: async (next: Partial<SlugFieldContractProps>) => {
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

    it('follows title changes with Ukrainian transliteration, stops after manual edit, and supports re-sync and validation', async () => {
      const view = await start({
        name: 'slug',
        label: 'Course address',
        prefix: 'https://courses.edu.ua/',
        source: 'Вступ до алгебри',
        required: true,
      })
      expect(input().value).toBe('vstup-do-alhebry')
      expect(new FormData(form()).get('slug')).toBe('vstup-do-alhebry')

      // Source update keeps following
      await view.update({ name: 'slug', label: 'Course address', prefix: 'https://courses.edu.ua/', source: 'Київський курс', required: true })
      await settle()
      expect(input().value).toBe('kyivskyi-kurs')

      // Manual edit detaches from source
      input().value = 'custom-slug'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      await view.update({ name: 'slug', label: 'Course address', prefix: 'https://courses.edu.ua/', source: 'Інший заголовок', required: true })
      await settle()
      expect(input().value).toBe('custom-slug')

      // Follow title button re-links
      host.querySelector<HTMLButtonElement>('.slug-field-follow')!.click()
      await settle()
      expect(input().value).toBe('inshyi-zaholovok')

      // Invalid manual slug blocks submission
      input().value = 'Bad Slug!'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(form().checkValidity()).toBe(false)

      // Form reset restores derived slug
      form().reset()
      await settle()
      expect(input().value).toBe('inshyi-zaholovok')
      expect(form().checkValidity()).toBe(true)
    })

    it.runIf(controlled)('asks a controlled owner to follow the title and keeps an address that was already saved', async () => {
      const onValueChange = vi.fn()
      const owner = await startOwned({ name: 'slug', label: 'Address', source: 'Перший курс', value: '', onValueChange })
      expect(input().value).toBe('pershyi-kurs')
      await owner.update({ source: 'Другий курс' })
      expect(input().value).toBe('druhyi-kurs')
      expect(onValueChange.mock.calls).toEqual([['pershyi-kurs'], ['druhyi-kurs']])

      // A saved record arrives later, with its own address and title.
      await owner.update({ value: 'saved-address', source: 'Збережений курс' })
      await owner.update({ source: 'Інша назва' })
      expect(input().value).toBe('saved-address')
      expect(onValueChange).toHaveBeenCalledTimes(2)
    })

    it.runIf(controlled)('keeps the caret while a controlled owner accepts every key', async () => {
      await startOwned({ name: 'slug', label: 'Address', value: 'coure' })
      input().focus()
      input().value = 'course'
      input().setSelectionRange(5, 5)
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([input().value, input().selectionStart]).toEqual(['course', 5])
    })

    it('reports derived changes, returns the focus to the field, and explains long and unusual text', async () => {
      const onValueChange = vi.fn()
      const props: SlugFieldContractProps = { name: 'slug', label: 'Address', source: 'Курс', maxLength: 12, required: true, onValueChange }
      const view = await start(props)
      await view.update({ ...props, source: 'Новий курс' })
      await settle()
      expect(onValueChange.mock.calls).toEqual([['novyi-kurs']])

      const error = () => host.querySelector('.slug-field-error')?.textContent
      input().value = 'much-too-long-address'
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(error()).toContain('12')

      const follow = host.querySelector<HTMLButtonElement>('.slug-field-follow')!
      follow.focus()
      follow.click()
      await settle()
      expect(document.activeElement).toBe(input())

      await view.update({ ...props, source: '東京' })
      await settle()
      expect([input().value, form().checkValidity()]).toEqual(['', false])
      expect(error()).toContain('title')
    })
  })
}
