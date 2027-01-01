import { flushSync, mount, tick, unmount, type ComponentProps } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Textarea from '../src/Textarea.svelte'
import Harness from './TextareaHarness.svelte'

type TextareaProps = ComponentProps<typeof Textarea>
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

async function setup(initial: TextareaProps = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  cleanup = () => unmount(app)
  await flush()
  return {
    container,
    app,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.textarea-wrapper')!,
    textarea: () => container.querySelector<HTMLTextAreaElement>('textarea.textarea')!,
    label: () => container.querySelector<HTMLLabelElement>('label.textarea-label'),
    clearBtn: () => container.querySelector<HTMLButtonElement>('.clear-button'),
    helper: () => container.querySelector<HTMLElement>('.input-helper'),
  }
}

describe('Svelte Textarea', () => {
  it('associates label, supports inside/outside placement, and wires error/description ARIA attributes', async () => {
    const view = await setup({
      label: 'Bio',
      description: 'Tell us about yourself.',
      'aria-describedby': 'bio-note',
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
    expect(textarea.getAttribute('aria-describedby')).toBe(`bio-note ${helper.id}`)
    expect(helper.querySelector('.input-description')?.textContent).toBe('Tell us about yourself.')

    view.app.update({ errorMessage: 'Bio is required', labelPlacement: 'outside' })
    await flush()

    expect(textarea.getAttribute('aria-invalid')).toBe('true')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(view.wrapper().querySelector(':scope > label.textarea-label')).toBe(view.label())
    expect(view.helper()!.querySelector('.input-error')?.textContent).toBe('Bio is required')
    expect(view.helper()!.querySelector('.input-description')).toBeNull()
    expect(textarea.getAttribute('aria-describedby')).toBe(`bio-note ${view.helper()!.id}`)
  })

  it('synchronizes bind:value updates and clears value while focusing textarea without submitting', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const view = await setup({ label: 'Notes', value: 'Draft' })
    view.form().addEventListener('submit', onSubmit)

    const textarea = view.textarea()
    expect(textarea.value).toBe('Draft')

    textarea.value = 'Line 1\nLine 2'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(view.app.getValue()).toBe('Line 1\nLine 2')

    view.app.setValue('Replaced')
    await flush()
    expect(textarea.value).toBe('Replaced')

    const clearBtn = view.clearBtn()!
    expect(clearBtn.type).toBe('button')
    expect(clearBtn.getAttribute('aria-label')).toBe('Clear textarea')
    clearBtn.click()
    await flush()

    expect(view.app.getValue()).toBe('')
    expect(textarea.value).toBe('')
    expect(document.activeElement).toBe(textarea)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('respects disabled/readOnly/clearable guards and native FormData submit and reset', async () => {
    const view = await setup({ name: 'summary', value: 'Initial summary' })
    const form = view.form()
    const textarea = view.textarea()

    expect(new FormData(form).get('summary')).toBe('Initial summary')

    textarea.value = 'Edited summary'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(new FormData(form).get('summary')).toBe('Edited summary')

    view.app.update({ readOnly: true })
    await flush()
    expect(textarea.readOnly).toBe(true)
    expect(view.clearBtn()).toBeNull()
    expect(new FormData(form).get('summary')).toBe('Edited summary')

    view.app.update({ readOnly: false, disabled: true })
    await flush()
    expect(textarea.disabled).toBe(true)
    expect(view.clearBtn()).toBeNull()
    expect(new FormData(form).has('summary')).toBe(false)

    view.app.update({ disabled: false, clearable: false })
    await flush()
    expect(view.clearBtn()).toBeNull()

    // Cancelled reset keeps current value
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await flush()
    expect(textarea.value).toBe('Edited summary')
    expect(view.app.getValue()).toBe('Edited summary')

    // Accepted reset restores initial value
    form.reset()
    await new Promise(resolve => setTimeout(resolve))
    await flush()
    expect(textarea.value).toBe('Initial summary')
    expect(view.app.getValue()).toBe('Initial summary')
    expect(new FormData(form).get('summary')).toBe('Initial summary')
  })
})
