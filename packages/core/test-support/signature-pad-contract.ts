import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatSignature, parseSignature } from '../src/signature.js'
import type { SignaturePadOptions } from '../src/signature-pad.js'

export interface SignaturePadContractProps extends Omit<SignaturePadOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface SignaturePadHarness {
  /** Replace all component props on the mounted instance. */
  update(props: SignaturePadContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const typed = (name: string) => formatSignature({ kind: 'typed', name })

/** Mount SignaturePad inside a native form in `host`. Web Components have no controlled mode. */
export function signaturePadContract(
  name: string,
  mount: (host: HTMLElement, props: SignaturePadContractProps) => SignaturePadHarness | Promise<SignaturePadHarness>,
  { controlled = true } = {},
) {
  describe(`${name} SignaturePad`, () => {
    let host: HTMLElement
    let app: SignaturePadHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(value: string) => host.querySelector<T>(`.signature-pad-${value}`)!
    const input = () => part<HTMLInputElement>('input')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.signature-pad-button[data-action="${action}"]`)!
    const submitted = () => new FormData(form()).get('signature')
    const path = () => {
      const signature = parseSignature(String(submitted()))
      return signature?.kind === 'drawn' ? signature.path : undefined
    }
    const text = (id: string | null) => id && document.getElementById(id)?.textContent
    /** The pad is 240 by 80 at (10, 20), half the size of the drawing box. */
    const resize = (width: number, height: number) => {
      part('image').getBoundingClientRect = () => new DOMRect(10, 20, width, height)
    }
    const start = async (props: SignaturePadContractProps) => {
      app = await mount(host, props)
      resize(240, 80)
      // jsdom refuses to capture pointers that only exist as dispatched events.
      part('surface').setPointerCapture = () => {}
      await app.flush()
      return app
    }
    // Form resets and focus checks run after the event that caused them.
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const pointer = (type: string, x: number, y: number, init: PointerEventInit = {}) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y })
      Object.defineProperties(event, { pointerId: { value: init.pointerId ?? 1 }, pointerType: { value: init.pointerType ?? 'mouse' } })
      part('surface').dispatchEvent(event)
    }
    const draw = async () => {
      pointer('pointerdown', 20, 30)
      pointer('pointermove', 30, 30)
      pointer('pointerup', 30, 40)
      await settle()
    }
    const line = 'M20 20Q20 20 30 20Q40 20 40 30L40 40'
    const type = async (value: string, ...events: string[]) => {
      input().focus()
      input().value = value
      for (const event of events) input().dispatchEvent(new Event(event, { bubbles: true }))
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

    it('names the field, the picture, and the text field for people who do not draw', async () => {
      await start({ label: 'Parent signature', description: 'Sign as in your passport', name: 'signature', defaultValue: typed('Olena <Koval>') })
      const group = host.querySelector('.signature-pad')!
      expect([group.getAttribute('role'), text(group.getAttribute('aria-labelledby'))?.trim()]).toEqual(['group', 'Parent signature'])
      expect([...input().labels!].map(label => label.textContent?.trim())).toEqual(['Parent signature', 'Or type your name'])
      expect([input().value, text(input().getAttribute('aria-describedby'))]).toEqual(['Olena <Koval>', 'Sign as in your passport'])
      expect([part('image').getAttribute('role'), part('image').getAttribute('aria-label')]).toEqual(['img', 'Typed signature: Olena <Koval>'])
      expect(part('name').textContent).toBe('Olena <Koval>')
      expect([button('undo'), button('clear')].map(item => [item.type, item.textContent?.trim(), item.getAttribute('aria-disabled')]))
        .toEqual([['button', 'Undo', 'true'], ['button', 'Clear', null]])
      expect(submitted()).toBe(typed('Olena <Koval>'))
    })

    it('draws in screen-independent units and submits one SVG after each stroke', async () => {
      const values: unknown[] = []
      await start({ name: 'signature', onValueChange: value => values.push([value, submitted()]) })
      expect([part('surface').hasAttribute('data-blank'), submitted()]).toEqual([true, ''])
      pointer('pointerdown', 20, 30)
      pointer('pointermove', 30, 30)
      expect(part('live').getAttribute('d')).toBe('M20 20Q20 20 30 20L40 20')
      expect([part('surface').hasAttribute('data-blank'), values]).toEqual([false, []])
      pointer('pointerup', 30, 40)
      await settle()
      expect([part('live').getAttribute('d') || '', part('ink').getAttribute('d'), path()]).toEqual(['', line, line])
      expect([part('image').getAttribute('aria-label'), part('status').textContent]).toEqual(['Drawn signature', 'Drawn signature'])
      // The same gesture on a pad of twice the size covers half the distance, and the first stroke stays.
      resize(480, 160)
      await draw()
      expect(path()).toBe(`${line}M10 10Q10 10 15 10Q20 10 20 15L20 20`)
      // Native form values are ready before the callback runs.
      expect(values).toHaveLength(2)
      for (const [value, form] of values as [string, string][]) expect(form).toBe(value)
    })

    it('ignores a second finger, lets a pen replace a resting palm, and drops a cancelled stroke', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'signature', onValueChange })
      pointer('pointerdown', 20, 30, { pointerType: 'touch' })
      pointer('pointerdown', 100, 30, { pointerType: 'touch', pointerId: 2 })
      pointer('pointerup', 100, 30, { pointerType: 'touch', pointerId: 2 })
      expect(onValueChange).not.toHaveBeenCalled()
      pointer('pointerdown', 60, 60, { pointerType: 'pen', pointerId: 3 })
      pointer('pointerup', 20, 30, { pointerType: 'touch' })
      pointer('pointerup', 60, 60, { pointerType: 'pen', pointerId: 3 })
      await settle()
      expect(path()).toBe('M100 80L100.1 80')
      pointer('pointerdown', 20, 30, { pointerType: 'touch' })
      pointer('pointercancel', 20, 30, { pointerType: 'touch' })
      await settle()
      expect([part('live').getAttribute('d') || '', path()]).toEqual(['', 'M100 80L100.1 80'])
      expect(onValueChange).toHaveBeenCalledOnce()
    })

    it('signs with a typed name and swaps between typing and drawing', async () => {
      await start({ name: 'signature' })
      await draw()
      await type('Ол', 'input')
      await type('Олена', 'input')
      expect([part('ink').getAttribute('d') || '', part('name').textContent, submitted()]).toEqual(['', 'Олена', typed('Олена')])
      await type('Олена', 'change')
      expect(part('status').textContent).toBe('Typed signature: Олена')
      button('undo').click()
      await settle()
      expect([input().value, path()]).toEqual(['', line])
      await type('Олена', 'input', 'change')
      await draw()
      expect([input().value, path()]).toEqual(['', line])
    })

    it('undoes and clears from buttons that keep keyboard focus', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'signature', onValueChange })
      button('undo').click()
      button('clear').click()
      await settle()
      expect(onValueChange).not.toHaveBeenCalled()
      await draw()
      button('clear').focus()
      button('clear').click()
      await settle()
      expect([submitted(), part('status').textContent, part('surface').hasAttribute('data-blank')]).toEqual(['', 'No signature', true])
      expect([document.activeElement, button('clear').getAttribute('aria-disabled'), button('clear').disabled]).toEqual([button('clear'), 'true', false])
      button('undo').click()
      await settle()
      expect([path(), onValueChange.mock.calls.length]).toEqual([line, 3])
    })

    it('requires a signature, points at the text field, and accepts either way of signing', async () => {
      await start({ name: 'signature', label: 'Signature', required: true })
      expect([input().required, part('error').hidden]).toEqual([true, true])
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect([part('error').textContent, input().getAttribute('aria-invalid')]).toEqual(['Draw your signature or type your name.', 'true'])
      await draw()
      expect([form().checkValidity(), part('error').hidden, input().hasAttribute('aria-invalid')]).toEqual([true, true, false])
      button('clear').click()
      await settle()
      expect(form().checkValidity()).toBe(false)
      await type('Olena', 'input')
      expect(form().checkValidity()).toBe(true)
    })

    it('uses ARIA validation in a novalidate form', async () => {
      await start({ name: 'signature', required: true })
      form().noValidate = true
      await settle()
      expect([input().required, input().getAttribute('aria-required')]).toEqual([false, 'true'])
      expect(part('error').textContent).toBe('Draw your signature or type your name.')
      expect(form().checkValidity()).toBe(true)
    })

    it('restores the default on reset without a change callback and respects a cancelled reset', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'signature', defaultValue: typed('Olena'), onValueChange })
      const cancel = (event: Event) => event.preventDefault()
      await draw()
      onValueChange.mockClear()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(path()).toBe(line)
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([input().value, submitted(), button('undo').getAttribute('aria-disabled')]).toEqual(['Olena', typed('Olena'), 'true'])
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it('excludes a disabled field and keeps a read-only signature submitted but locked', async () => {
      const props = { name: 'signature', defaultValue: typed('Olena') }
      const pad = await start({ ...props, disabled: true })
      const buttons = () => [button('undo').disabled, button('clear').disabled]
      expect([input().disabled, ...buttons(), submitted()]).toEqual([true, true, true, null])
      await pad.update({ ...props, readOnly: true })
      await settle()
      expect([input().disabled, input().readOnly, ...buttons()]).toEqual([false, true, true, true])
      await draw()
      expect([part('live').getAttribute('d') || '', submitted()]).toEqual(['', typed('Olena')])
      await pad.update(props)
      await settle()
      await draw()
      expect(path()).toBe(line)
    })

    it('shows the application error and translated text', async () => {
      const labels = { hint: 'Підпишіть тут', type: 'Або введіть ім’я', undo: 'Скасувати', clear: 'Очистити', empty: 'Немає підпису' }
      await start({ label: 'Підпис', labels, errorMessage: 'Підпис не збігається' })
      expect([part('hint').textContent, part('type').textContent, button('undo').textContent?.trim(), button('clear').textContent?.trim()])
        .toEqual(['Підпишіть тут', 'Або введіть ім’я', 'Скасувати', 'Очистити'])
      expect(part('image').getAttribute('aria-label')).toBe('Немає підпису')
      expect([text(input().getAttribute('aria-describedby')), input().getAttribute('aria-invalid')]).toEqual(['Підпис не збігається', 'true'])
    })

    it.runIf(controlled)('drops a signature the owner rejects and follows the one it accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'signature', value: '', onValueChange }
      const pad = await start(props)
      await draw()
      await type('Olena', 'input', 'change')
      expect(onValueChange).toHaveBeenCalledTimes(2)
      expect([part('ink').getAttribute('d') || '', input().value, submitted(), part('status').textContent]).toEqual(['', '', '', ''])
      await pad.update({ ...props, value: typed('Ivan') })
      await settle()
      expect([part('name').textContent, input().value, submitted()]).toEqual(['Ivan', 'Ivan', typed('Ivan')])
    })
  })
}
