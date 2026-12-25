import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChoiceCardsOptions } from '../src/choice-cards.js'

export interface ChoiceCardsContractProps
  extends Omit<ChoiceCardsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
}

export interface ChoiceCardsHarness {
  update(props: ChoiceCardsContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleOptions = [
  { value: 'online', title: 'Online', description: 'Live stream', imageSrc: '/avatar-demo.svg', badge: 'Popular' },
  { value: 'campus', title: 'Campus', description: 'In person', imageSrc: '/avatar-demo.svg' },
  { value: 'archive', title: 'Archive', disabled: true },
]

export function choiceCardsContract(
  name: string,
  mount: (host: HTMLElement, props: ChoiceCardsContractProps) => ChoiceCardsHarness | Promise<ChoiceCardsHarness>,
  { controlled = true } = {},
) {
  describe(`${name} ChoiceCards`, () => {
    let host: HTMLElement
    let app: ChoiceCardsHarness | undefined

    const start = async (props: ChoiceCardsContractProps) => {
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
    const inputFor = (val: string) => host.querySelector<HTMLInputElement>(`.choice-card-input[value="${val}"]`)!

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

    it('renders native radio cards with images, enforces required, and submits selected value', async () => {
      await start({ name: 'format', label: 'Class format', options: sampleOptions, selectionMode: 'single', required: true })
      expect(inputFor('online').type).toBe('radio')
      expect(inputFor('online').required).toBe(true)
      expect(inputFor('archive').disabled).toBe(true)
      expect(host.querySelectorAll('.choice-card-media')).toHaveLength(2)
      expect(form().checkValidity()).toBe(false)

      inputFor('online').click()
      await settle()
      expect(form().checkValidity()).toBe(true)
      expect(new FormData(form()).get('format')).toBe('online')

      inputFor('campus').click()
      await settle()
      expect(new FormData(form()).get('format')).toBe('campus')

      form().reset()
      await settle()
      expect(new FormData(form()).get('format')).toBeNull()
    })

    it('supports checkbox multiple mode, disabled, and readOnly', async () => {
      const view = await start({
        name: 'tracks',
        label: 'Tracks',
        options: sampleOptions,
        selectionMode: 'multiple',
        defaultValue: ['online'],
      })
      expect(inputFor('online').type).toBe('checkbox')
      inputFor('campus').click()
      await settle()
      expect(new FormData(form()).getAll('tracks')).toEqual(['online', 'campus'])

      await view.update({ name: 'tracks', label: 'Tracks', options: sampleOptions, selectionMode: 'multiple', defaultValue: ['online'], disabled: true })
      await settle()
      expect(new FormData(form()).getAll('tracks')).toEqual([])
    })

    it.runIf(controlled)('respects controlled selection', async () => {
      const onValueChange = vi.fn()
      const props: ChoiceCardsContractProps = { name: 'format', label: 'Format', options: sampleOptions, value: ['online'], onValueChange }
      const view = await start(props)
      inputFor('campus').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith(['campus'])
      expect(inputFor('online').checked).toBe(true)

      await view.update({ ...props, value: ['campus'] })
      await settle()
      expect(inputFor('campus').checked).toBe(true)
    })

    it('keeps the card and its focus, and shows a default whose options arrive later', async () => {
      const props: ChoiceCardsContractProps = { name: 'format', label: 'Format', options: [], defaultValue: ['campus'] }
      const view = await start(props)
      await view.update({ ...props, options: sampleOptions })
      await settle()
      expect(inputFor('campus').checked).toBe(true)

      const card = inputFor('online')
      card.focus()
      card.click()
      await settle()
      expect([inputFor('online') === card, document.activeElement === card, card.checked]).toEqual([true, true, true])
    })

    it('shows the missing choice without blocking the form when the application validates it', async () => {
      await start({ name: 'format', label: 'Format', options: sampleOptions, required: true, validationBehavior: 'aria' })
      expect(host.querySelector('.choice-cards-error')?.textContent).toBe('Select at least one option.')
      expect(form().checkValidity()).toBe(true)
    })

    it('needs one card, not every card, when several can be chosen', async () => {
      await start({ name: 'format', label: 'Format', options: sampleOptions, selectionMode: 'multiple', required: true })
      expect(form().checkValidity()).toBe(false)
      inputFor('campus').click()
      await settle()
      expect(form().checkValidity()).toBe(true)
      expect(new FormData(form()).getAll('format')).toEqual(['campus'])
      inputFor('campus').click()
      await settle()
      expect(form().checkValidity()).toBe(false)
    })

    it('does not block a form that the person may only read', async () => {
      await start({ name: 'format', label: 'Format', options: sampleOptions, required: true, readOnly: true })
      expect(form().checkValidity()).toBe(true)
      inputFor('online').click()
      await settle()
      expect(inputFor('online').checked).toBe(false)
    })
  })
}
