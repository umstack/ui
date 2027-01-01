import { createApp, h, nextTick, shallowReactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Textarea from '../src/Textarea.vue'
import { resetForm } from '../../core/test-support/reset-form.js'

type TextareaProps = { -readonly [K in keyof InstanceType<typeof Textarea>['$props']]: InstanceType<typeof Textarea>['$props'][K] } & Record<string, unknown>

let cleanup = () => {}

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
})

async function mountTextarea(
  initial: TextareaProps = {},
  slots: Record<string, () => unknown> = {},
) {
  const props = shallowReactive<TextareaProps>({ ...initial })
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h('form', [h(Textarea, props, slots)]),
  })
  app.mount(container)
  cleanup = () => app.unmount()
  await nextTick()
  return {
    container,
    props,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.textarea-wrapper')!,
    textarea: () => container.querySelector<HTMLTextAreaElement>('textarea.textarea')!,
    label: () => container.querySelector<HTMLLabelElement>('label.textarea-label'),
    clearBtn: () => container.querySelector<HTMLButtonElement>('.clear-button'),
    helper: () => container.querySelector<HTMLElement>('.input-helper'),
    update: async (next: Partial<TextareaProps>) => {
      Object.assign(props, next)
      await nextTick()
    },
  }
}

describe('Vue Textarea', () => {
  it('associates label, supports inside/outside labelPlacement, and wires error/description ARIA ids', async () => {
    const view = await mountTextarea({
      label: 'Bio',
      description: 'Tell us about yourself.',
      ariaDescribedby: 'bio-hint',
      rows: 4,
      required: true,
      minLength: 5,
      maxLength: 200,
    })

    const textarea = view.textarea()
    const label = view.label()!
    const helper = view.helper()!

    expect(textarea.id).not.toBe('')
    expect(label.htmlFor).toBe(textarea.id)
    expect(view.container.querySelector('.textarea-field-wrapper > label.textarea-label')).toBe(label)
    expect(textarea.rows).toBe(4)
    expect(textarea.required).toBe(true)
    expect(textarea.minLength).toBe(5)
    expect(textarea.maxLength).toBe(200)
    expect(textarea.getAttribute('aria-invalid')).toBeNull()
    expect(textarea.getAttribute('aria-describedby')).toBe(`bio-hint ${helper.id}`)
    expect(helper.querySelector('.input-description')?.textContent).toBe('Tell us about yourself.')

    await view.update({ errorMessage: 'Bio is too short', labelPlacement: 'outside' })
    expect(textarea.getAttribute('aria-invalid')).toBe('true')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(view.wrapper().querySelector(':scope > label.textarea-label')).toBe(view.label())
    expect(view.helper()!.querySelector('.input-error')?.textContent).toBe('Bio is too short')
    expect(view.helper()!.querySelector('.input-description')).toBeNull()
    expect(textarea.getAttribute('aria-describedby')).toBe(`bio-hint ${view.helper()!.id}`)
  })

  it('supports v-model two-way binding, controlled rejection, and uncontrolled typing across prop updates', async () => {
    const rejected: Array<string | undefined> = []
    const locked = await mountTextarea({
      label: 'Locked',
      modelValue: 'FIXED',
      'onUpdate:modelValue': (next: string | undefined) => rejected.push(next),
    })

    const lockedEl = locked.textarea()
    expect(lockedEl.value).toBe('FIXED')
    lockedEl.value = 'MUTATED'
    lockedEl.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(rejected).toEqual(['MUTATED'])
    expect(lockedEl.value).toBe('FIXED')

    cleanup()
    document.body.replaceChildren()

    const updates: Array<string | undefined> = []
    const controlled = await mountTextarea({
      label: 'Notes',
      modelValue: 'Draft',
      'onUpdate:modelValue': (next: string | undefined) => {
        updates.push(next)
        controlled.props.modelValue = next
      },
    })

    const textarea = controlled.textarea()
    expect(textarea.value).toBe('Draft')

    textarea.value = 'Updated draft'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(updates).toEqual(['Updated draft'])
    expect(controlled.props.modelValue).toBe('Updated draft')
    expect(textarea.value).toBe('Updated draft')

    cleanup()
    document.body.replaceChildren()

    const uncontrolled = await mountTextarea({ label: 'Comment' })
    const uncontrolledEl = uncontrolled.textarea()
    uncontrolledEl.value = 'Line 1\nLine 2'
    uncontrolledEl.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(uncontrolledEl.value).toBe('Line 1\nLine 2')

    await uncontrolled.update({ placeholder: 'Write here' })
    expect(uncontrolledEl.value).toBe('Line 1\nLine 2')
  })

  it('clears value, focuses textarea without submitting, and respects clearable/disabled/readOnly guards', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const view = await mountTextarea({
      label: 'Message',
      modelValue: 'Hello world',
      'onUpdate:modelValue': (next: string | undefined) => {
        view.props.modelValue = next
      },
    })
    view.form().addEventListener('submit', onSubmit)

    const clearBtn = view.clearBtn()!
    expect(clearBtn).not.toBeNull()
    expect(clearBtn.type).toBe('button')
    expect(clearBtn.getAttribute('aria-label')).toBe('Clear textarea')

    clearBtn.click()
    await nextTick()
    expect(view.props.modelValue).toBe('')
    expect(view.textarea().value).toBe('')
    expect(document.activeElement).toBe(view.textarea())
    expect(onSubmit).not.toHaveBeenCalled()

    await view.update({ disabled: true })
    expect(view.clearBtn()).toBeNull()
    expect(view.textarea().disabled).toBe(true)

    await view.update({ disabled: false, readOnly: true })
    expect(view.clearBtn()).toBeNull()
    expect(view.textarea().readOnly).toBe(true)

    await view.update({ readOnly: false, clearable: false })
    expect(view.clearBtn()).toBeNull()
  })

  it('participates in native FormData submission and form reset while excluding disabled fields', async () => {
    const view = await mountTextarea({ name: 'summary' })
    const form = view.form()
    const textarea = view.textarea()

    textarea.value = 'Edited summary'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(new FormData(form).get('summary')).toBe('Edited summary')

    await view.update({ readOnly: true })
    expect(new FormData(form).get('summary')).toBe('Edited summary')

    await view.update({ readOnly: false, disabled: true })
    expect(new FormData(form).has('summary')).toBe(false)

    await view.update({ disabled: false })
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    await resetForm(form)
    await nextTick()
    expect(textarea.value).toBe('Edited summary')

    await resetForm(form)
    await nextTick()
    expect(textarea.value).toBe('')
    expect(new FormData(form).get('summary')).toBe('')
  })
})
