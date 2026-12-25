import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RatingOptions } from '../src/rating.js'

export interface RatingContractProps
  extends Omit<RatingOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: number | null) => void
}

export interface RatingHarness {
  update(props: RatingContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function ratingContract(
  name: string,
  mount: (host: HTMLElement, props: RatingContractProps) => RatingHarness | Promise<RatingHarness>,
  { controlled = true } = {},
) {
  describe(`${name} Rating`, () => {
    let host: HTMLElement
    let app: RatingHarness | undefined

    const start = async (props: RatingContractProps) => {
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
    const radio = (n: number) => host.querySelector<HTMLInputElement>(`.rating-input[value="${n}"]`)!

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

    it('shows the missing rating without blocking the form when the application validates it', async () => {
      await start({ name: 'score', label: 'Rating', max: 5, required: true, validationBehavior: 'aria' })
      expect(host.querySelector('.rating-error')?.textContent).toBe('Choose a rating.')
      expect(form().checkValidity()).toBe(true)
    })

    it('uses native radio buttons, submits selected rating, clears when allowed, and resets', async () => {
      await start({ name: 'score', label: 'Course rating', max: 5, allowClear: true, required: true })
      expect(host.querySelectorAll('.rating-input')).toHaveLength(5)
      expect(form().checkValidity()).toBe(false)

      radio(4).click()
      await settle()
      expect(form().checkValidity()).toBe(true)
      expect(new FormData(form()).get('score')).toBe('4')
      expect(host.querySelector('.rating-status')?.textContent).toBe('Rated 4 out of 5.')

      host.querySelector<HTMLButtonElement>('.rating-clear')!.click()
      await settle()
      expect(new FormData(form()).get('score')).toBeNull()

      radio(2).click()
      await settle()
      form().reset()
      await settle()
      expect(new FormData(form()).get('score')).toBeNull()
    })

    it('renders number variant and excludes disabled rating from FormData', async () => {
      await start({ name: 'nps', label: 'Score', variant: 'number', max: 10, defaultValue: 8, disabled: true })
      expect(host.querySelectorAll('.rating-input')).toHaveLength(10)
      expect(new FormData(form()).get('nps')).toBeNull()
    })

    it.runIf(controlled)('respects controlled value', async () => {
      const onValueChange = vi.fn()
      const props: RatingContractProps = { name: 'score', label: 'Rating', value: 3, onValueChange }
      const view = await start(props)
      radio(5).click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith(5)
      expect(radio(3).checked).toBe(true)

      await view.update({ ...props, value: 5 })
      await settle()
      expect(radio(5).checked).toBe(true)
    })

    it('keeps the focus after a choice and after clearing, and does not block a read-only form', async () => {
      const view = await start({ name: 'score', label: 'Rating', allowClear: true })
      const star = radio(3)
      star.focus()
      star.click()
      await settle()
      expect([radio(3) === star, document.activeElement === star]).toEqual([true, true])

      const clear = host.querySelector<HTMLButtonElement>('.rating-clear')!
      clear.focus()
      clear.click()
      await settle()
      expect(document.activeElement).toBe(radio(1))
      expect(new FormData(form()).get('score')).toBeNull()

      await view.update({ name: 'score', label: 'Rating', required: true, readOnly: true })
      await settle()
      expect(form().checkValidity()).toBe(true)
    })
  })
}
