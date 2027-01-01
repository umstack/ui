// As in html-parity.ts: every adapter typechecks its suite with its own settings and shares only this import.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./cli-templates.d.ts" />
import { afterEach, describe, expect, it, vi } from 'vitest'

export interface CounterTemplateProps {
  initial?: number
  step?: number
}

export interface ToggleTemplateProps {
  defaultActive?: boolean
  onToggle?: (active: boolean) => void
}

export interface TemplateHarness<Props> {
  container: HTMLElement
  update: (props: Props) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

type Mount<Props> = (props: Props) => TemplateHarness<Props> | Promise<TemplateHarness<Props>>

/** The files that `library add` writes behave the same and use the same labels in every framework. */
export function cliTemplatesContract(adapter: string, mounts: { counter: Mount<CounterTemplateProps>; toggle: Mount<ToggleTemplateProps> }) {
  describe(`${adapter} CLI templates`, () => {
    let destroy: (() => void | Promise<void>) | undefined
    afterEach(async () => {
      if (destroy) await destroy()
      destroy = undefined
      document.body.replaceChildren()
    })

    async function start<Props>(mount: Mount<Props>, props: Props) {
      // Inside a form, a button without a type would send it.
      const submit = vi.fn((event: Event) => event.preventDefault())
      const app = await mount(props)
      destroy = app.destroy
      const form = document.createElement('form')
      form.addEventListener('submit', submit)
      app.container.before(form)
      form.append(app.container)
      await app.flush()
      const buttons = () => [...app.container.querySelectorAll('button')]
      const press = async (index: number) => {
        const button = buttons()[index]
        if (!button) throw new Error(`There is no button ${index}.`)
        button.focus()
        button.click()
        await app.flush()
        // A new element instead of the old one would lose the focus.
        expect(document.activeElement).toBe(button)
        expect(submit).not.toHaveBeenCalled()
      }
      return { ...app, buttons, press, update: async (next: Props) => { await app.update(next); await app.flush() } }
    }

    it('counts from zero in steps of one and announces the number', async () => {
      const { container, buttons, press } = await start(mounts.counter, {})
      const outputs = [...container.querySelectorAll('output')]
      expect(outputs.map(output => [output.getAttribute('aria-live'), output.getAttribute('aria-atomic')])).toEqual([['polite', 'true']])
      const text = () => outputs.map(output => output.textContent).join()
      expect(buttons().map(button => [button.getAttribute('aria-label'), String(button.textContent).trim()])).toEqual([['Increase count', '+'], ['Decrease count', '-']])
      expect(text()).toBe('0')
      await press(0)
      await press(0)
      expect(text()).toBe('2')
      await press(1)
      await press(1)
      await press(1)
      expect(text()).toBe('-1')
    })

    it('reads the first number once and the latest step on each press', async () => {
      const { container, press, update } = await start(mounts.counter, { initial: 2, step: 3 })
      const text = () => [...container.querySelectorAll('output')].map(output => output.textContent).join()
      expect(text()).toBe('2')
      await press(0)
      expect(text()).toBe('5')
      await update({ initial: 100, step: 4 })
      expect(text()).toBe('5')
      await press(1)
      expect(text()).toBe('1')
    })

    it('switches between Off and On, also for screen readers', async () => {
      const { buttons, press } = await start(mounts.toggle, {})
      const state = () => buttons().map(button => [button.getAttribute('aria-pressed'), String(button.textContent).trim()])
      expect(state()).toEqual([['false', 'Off']])
      await press(0)
      expect(state()).toEqual([['true', 'On']])
      await press(0)
      expect(state()).toEqual([['false', 'Off']])
    })

    it('reads the first state once and reports each change to the latest listener', async () => {
      const first = vi.fn(), latest = vi.fn()
      const { buttons, press, update } = await start(mounts.toggle, { defaultActive: true, onToggle: first })
      const state = () => buttons().map(button => button.getAttribute('aria-pressed'))
      expect(state()).toEqual(['true'])
      await update({ defaultActive: false, onToggle: latest })
      expect(state()).toEqual(['true'])
      await press(0)
      expect(state()).toEqual(['false'])
      await press(0)
      expect(first).not.toHaveBeenCalled()
      expect(latest.mock.calls).toEqual([[false], [true]])
    })
  })
}
