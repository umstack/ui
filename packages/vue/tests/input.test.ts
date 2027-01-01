import { createApp, h, nextTick, shallowReactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Input from '../src/Input.vue'

type InputProps = { -readonly [K in keyof InstanceType<typeof Input>['$props']]: InstanceType<typeof Input>['$props'][K] } & Record<string, unknown>

let cleanup = () => {}

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
})

async function mountInput(
  initial: InputProps = {},
  slots: Record<string, () => unknown> = {},
) {
  const props = shallowReactive<InputProps>({ ...initial })
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h('form', [h(Input, props, slots)]),
  })
  app.mount(container)
  cleanup = () => app.unmount()
  await nextTick()
  return {
    container,
    props,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.input-wrapper')!,
    input: () => container.querySelector<HTMLInputElement>('input.input')!,
    label: () => container.querySelector<HTMLLabelElement>('label.input-label'),
    clearBtn: () => container.querySelector<HTMLButtonElement>('.input-clear-btn'),
    helper: () => container.querySelector<HTMLElement>('.input-helper'),
    update: async (next: Partial<InputProps>) => {
      Object.assign(props, next)
      await nextTick()
    },
  }
}

describe('Vue Input', () => {
  it('links label to native input, toggles outside/inside placement, and wires ARIA validation and helper ids', async () => {
    const view = await mountInput({
      label: 'Work email',
      description: 'We never share it.',
      ariaDescribedby: 'external-note',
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

    await view.update({ errorMessage: 'Invalid email address' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(view.helper()!.querySelector('.input-error')?.textContent).toBe('Invalid email address')
    expect(view.helper()!.querySelector('.input-description')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBe(`external-note ${view.helper()!.id}`)

    await view.update({ labelPlacement: 'inside' })
    expect(view.container.querySelector('.input-field-wrapper > label.input-label')).toBe(view.label())
  })

  it('supports v-model two-way binding, controlled rejection, and uncontrolled local state across unrelated updates', async () => {
    const rejected: Array<string | undefined> = []
    const locked = await mountInput({
      label: 'Code',
      modelValue: 'FIXED',
      'onUpdate:modelValue': (next: string | undefined) => rejected.push(next),
    })

    const lockedInput = locked.input()
    expect(lockedInput.value).toBe('FIXED')
    lockedInput.value = 'MUTATED'
    lockedInput.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(rejected).toEqual(['MUTATED'])
    expect(lockedInput.value).toBe('FIXED')

    cleanup()
    document.body.replaceChildren()

    const updates: Array<string | undefined> = []
    const controlled = await mountInput({
      label: 'Username',
      modelValue: 'ada',
      'onUpdate:modelValue': (next: string | undefined) => {
        updates.push(next)
        controlled.props.modelValue = next
      },
    })

    const controlledInput = controlled.input()
    expect(controlledInput.value).toBe('ada')

    controlledInput.value = 'grace'
    controlledInput.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(updates).toEqual(['grace'])
    expect(controlled.props.modelValue).toBe('grace')
    expect(controlledInput.value).toBe('grace')

    await controlled.update({ modelValue: 'linus' })
    expect(controlledInput.value).toBe('linus')

    cleanup()
    document.body.replaceChildren()

    const uncontrolledUpdates: Array<string | undefined> = []
    const uncontrolled = await mountInput({
      label: 'City',
      'onUpdate:modelValue': (next: string | undefined) => uncontrolledUpdates.push(next),
    })

    const uncontrolledInput = uncontrolled.input()
    expect(uncontrolledInput.value).toBe('')
    uncontrolledInput.value = 'Kyiv'
    uncontrolledInput.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(uncontrolledUpdates).toEqual(['Kyiv'])
    expect(uncontrolledInput.value).toBe('Kyiv')

    await uncontrolled.update({ description: 'Capital city' })
    expect(uncontrolledInput.value).toBe('Kyiv')
  })

  it('clears value, focuses input, emits clear without submitting, and hides clear button when disabled, readOnly, or not clearable', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const onClear = vi.fn()
    const updates: Array<string | undefined> = []
    const view = await mountInput({
      label: 'Search',
      modelValue: 'hello',
      'onUpdate:modelValue': (next: string | undefined) => {
        updates.push(next)
        view.props.modelValue = next
      },
      onClear,
    })
    view.form().addEventListener('submit', onSubmit)

    const clearBtn = view.clearBtn()!
    expect(clearBtn).not.toBeNull()
    expect(clearBtn.type).toBe('button')
    expect(clearBtn.getAttribute('aria-label')).toBe('Clear input')

    clearBtn.click()
    await nextTick()
    expect(view.props.modelValue).toBe('')
    expect(view.input().value).toBe('')
    expect(document.activeElement).toBe(view.input())
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(updates).toEqual([''])
    expect(onSubmit).not.toHaveBeenCalled()

    await view.update({ disabled: true })
    expect(view.clearBtn()).toBeNull()

    await view.update({ disabled: false, readOnly: true })
    expect(view.clearBtn()).toBeNull()

    await view.update({ readOnly: false, clearable: false })
    expect(view.clearBtn()).toBeNull()

    await view.update({ clearable: true })
    expect(view.clearBtn()).not.toBeNull()
  })

  it('integrates with native FormData, constraints, disabled/readOnly guards, slots, and native form reset', async () => {
    const view = await mountInput(
      {
        name: 'quantity',
        type: 'number',
        min: 1,
        max: 10,
        step: 1,
        pattern: '[0-9]+',
        autoComplete: 'off',
        minLength: 1,
        maxLength: 3,
      },
      {
        start: () => h('span', { class: 'slot-start' }, '#'),
        end: () => h('span', { class: 'slot-end' }, 'pcs'),
      },
    )

    const input = view.input()
    const form = view.form()
    expect(input.type).toBe('number')
    expect(input.min).toBe('1')
    expect(input.max).toBe('10')
    expect(input.step).toBe('1')
    expect(input.pattern).toBe('[0-9]+')
    expect(input.getAttribute('autocomplete')).toBe('off')
    expect(input.minLength).toBe(1)
    expect(input.maxLength).toBe(3)
    expect(view.container.querySelector('.slot-start')?.textContent).toBe('#')
    expect(view.container.querySelector('.slot-end')?.textContent).toBe('pcs')

    input.value = '7'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(new FormData(form).get('quantity')).toBe('7')

    await view.update({ disabled: true })
    expect(input.disabled).toBe(true)
    expect(view.wrapper().dataset.disabled).toBe('true')
    expect(new FormData(form).has('quantity')).toBe(false)

    await view.update({ disabled: false, readOnly: true })
    expect(input.disabled).toBe(false)
    expect(input.readOnly).toBe(true)
    expect(new FormData(form).get('quantity')).toBe('7')

    await view.update({ readOnly: false })

    // Cancelled reset keeps current value
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await nextTick()
    expect(input.value).toBe('7')

    // Accepted reset restores initial empty value
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await nextTick()
    expect(input.value).toBe('')
    expect(new FormData(form).get('quantity')).toBe('')

    // Unmount detaches the form reset listener cleanly
    const removeSpy = vi.spyOn(form, 'removeEventListener')
    cleanup()
    cleanup = () => {}
    expect(removeSpy).toHaveBeenCalledWith('reset', expect.any(Function))
  })
})
