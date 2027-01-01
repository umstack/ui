import { flushSync, mount, tick, unmount, type ComponentProps } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Input from '../src/Input.svelte'
import Harness from './InputHarness.svelte'

type InputProps = ComponentProps<typeof Input>
let cleanup = async () => {}
const flush = async () => {
  flushSync()
  await tick()
  flushSync()
  await tick()
}

afterEach(async () => {
  await cleanup()
  document.body.replaceChildren()
})

async function setup(initial: InputProps = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  cleanup = () => unmount(app)
  await flush()
  return {
    container,
    app,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.input-wrapper')!,
    input: () => container.querySelector<HTMLInputElement>('input.input')!,
    label: () => container.querySelector<HTMLLabelElement>('label.input-label'),
    clearBtn: () => container.querySelector<HTMLButtonElement>('.input-clear-btn'),
    helper: () => container.querySelector<HTMLElement>('.input-helper'),
  }
}

describe('Svelte Input', () => {
  it('links label to native input, supports inside/outside labelPlacement, and wires ARIA validation/description ids', async () => {
    const view = await setup({
      label: 'Work email',
      description: 'We never share it.',
      'aria-describedby': 'external-note',
      required: true,
      variant: 'bordered',
      size: 'lg',
    })

    const input = view.input()
    const label = view.label()!
    const helper = view.helper()!

    expect(input.id).not.toBe('')
    expect(label.htmlFor).toBe(input.id)
    expect(view.wrapper().querySelector(':scope > label.input-label')).toBe(label)
    expect(input.required).toBe(true)
    expect(view.wrapper().dataset.required).toBe('true')
    expect(view.wrapper().dataset.invalid).toBeUndefined()
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBe(`external-note ${helper.id}`)
    expect(helper.querySelector('.input-description')?.textContent).toBe('We never share it.')

    view.app.update({ errorMessage: 'Invalid email address', labelPlacement: 'inside' })
    await flush()

    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(view.container.querySelector('.input-field-wrapper > label.input-label')).toBe(view.label())
    expect(view.helper()!.querySelector('.input-error')?.textContent).toBe('Invalid email address')
    expect(view.helper()!.querySelector('.input-description')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBe(`external-note ${view.helper()!.id}`)
  })

  it('supports bidirectional bind:value and uncontrolled local updates across unrelated prop changes', async () => {
    const bound = await setup({ label: 'Username', value: 'ada' })
    const input = bound.input()
    expect(input.value).toBe('ada')
    expect(bound.app.getValue()).toBe('ada')

    input.value = 'grace'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(bound.app.getValue()).toBe('grace')
    expect(input.value).toBe('grace')

    bound.app.setValue('linus')
    await flush()
    expect(input.value).toBe('linus')

    await cleanup()
    document.body.replaceChildren()

    const container = document.createElement('div')
    document.body.append(container)
    const direct = mount(Input, { target: container, props: { label: 'City' } })
    cleanup = () => unmount(direct)
    await flush()

    const directInput = container.querySelector<HTMLInputElement>('input.input')!
    directInput.value = 'Kyiv'
    directInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(directInput.value).toBe('Kyiv')
  })

  it('clears value, focuses input, fires onClear without submitting, and hides clear button when disabled, readOnly, or not clearable', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const onClear = vi.fn()
    const view = await setup({ label: 'Search', value: 'hello', onClear })
    view.form().addEventListener('submit', onSubmit)

    const clearBtn = view.clearBtn()!
    expect(clearBtn).not.toBeNull()
    expect(clearBtn.type).toBe('button')
    expect(clearBtn.getAttribute('aria-label')).toBe('Clear input')

    clearBtn.click()
    await flush()
    expect(view.app.getValue()).toBe('')
    expect(view.input().value).toBe('')
    expect(document.activeElement).toBe(view.input())
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()

    view.app.update({ disabled: true })
    await flush()
    expect(view.clearBtn()).toBeNull()

    view.app.update({ disabled: false, readOnly: true })
    await flush()
    expect(view.clearBtn()).toBeNull()

    view.app.update({ readOnly: false, clearable: false })
    await flush()
    expect(view.clearBtn()).toBeNull()

    view.app.update({ clearable: true })
    await flush()
    expect(view.clearBtn()).not.toBeNull()
  })

  it('integrates with native FormData, constraints, disabled/readOnly guards, and native form reset', async () => {
    const view = await setup({
      name: 'quantity',
      type: 'number',
      value: '2',
      min: 1,
      max: 10,
      step: 1,
      pattern: '[0-9]+',
      autoComplete: 'off',
      minLength: 1,
      maxLength: 3,
    })

    const form = view.form()
    const input = view.input()
    expect(input.type).toBe('number')
    expect(input.min).toBe('1')
    expect(input.max).toBe('10')
    expect(input.step).toBe('1')
    expect(input.pattern).toBe('[0-9]+')
    expect(input.getAttribute('autocomplete')).toBe('off')
    expect(input.minLength).toBe(1)
    expect(input.maxLength).toBe(3)
    expect(new FormData(form).get('quantity')).toBe('2')

    input.value = '7'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(new FormData(form).get('quantity')).toBe('7')

    view.app.update({ disabled: true })
    await flush()
    expect(input.disabled).toBe(true)
    expect(view.wrapper().dataset.disabled).toBe('true')
    expect(new FormData(form).has('quantity')).toBe(false)

    view.app.update({ disabled: false, readOnly: true })
    await flush()
    expect(input.readOnly).toBe(true)
    expect(new FormData(form).get('quantity')).toBe('7')

    view.app.update({ readOnly: false })
    await flush()

    // Cancelled reset keeps current value
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await flush()
    expect(input.value).toBe('7')
    expect(view.app.getValue()).toBe('7')

    // Accepted reset restores initial value in DOM and binding
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await flush()
    expect(input.value).toBe('2')
    expect(view.app.getValue()).toBe('2')
    expect(new FormData(form).get('quantity')).toBe('2')
  })
})
