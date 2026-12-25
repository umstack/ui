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
) {
  describe(`${name} SlugField`, () => {
    let host: HTMLElement
    let app: SlugFieldHarness | undefined

    const start = async (props: SlugFieldContractProps) => {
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
    const input = () => host.querySelector<HTMLInputElement>('.slug-field-input')!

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
  })
}
