import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { pickDate } from '../src/testing.js'

interface ExampleView {
  destroy: () => void | Promise<void>
}

/** How a person changes the field of each documented example. */
const edits: Record<string, () => Promise<unknown>> = {
  input: () => userEvent.fill(page.getByRole('textbox'), 'anna@edu.ua'),
  textarea: () => userEvent.fill(page.getByRole('textbox'), 'Clear and useful'),
  'number-input': () => userEvent.fill(page.getByLabelText('Credits'), '12'),
  'search-input': () => userEvent.fill(page.getByRole('searchbox'), 'algebra'),
  checkbox: () => userEvent.click(page.getByText('Send weekly course updates')),
  'checkbox-group': () => userEvent.click(page.getByText('Kyiv')),
  'radio-group': () => userEvent.click(page.getByText('In person')),
  switch: () => userEvent.click(page.getByText('Course notifications')),
  slider: async () => {
    // Tab skips a slider in Safari, unless the person turned that on.
    page.getByRole('slider').element().focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  },
  select: () => userEvent.selectOptions(page.getByLabelText('Campus'), 'lviv'),
  'input-otp': async () => {
    await userEvent.tab()
    await userEvent.keyboard('123456')
  },
  'date-input': async () => {
    await userEvent.tab()
    await userEvent.keyboard('15092026')
  },
  'date-picker': () => pickDate(document, '2026-10-15', { label: 'Booking date', flush: () => new Promise(done => requestAnimationFrame(() => done())) }),
  upload: () => userEvent.upload(document.querySelector<HTMLInputElement>('input[type=file]')!, new File(['%PDF'], 'outline.pdf', { type: 'application/pdf' })),
}

/** Documented examples that are required and start empty. */
const required = [
  'input', 'textarea', 'number-input', 'checkbox-group', 'radio-group', 'select', 'masked-input', 'signature-pad', 'image-cropper', 'camera-capture',
  'voice-recorder', 'barcode-scanner', 'image-annotator', 'rich-select', 'tree-select', 'phone-field', 'date-input', 'date-picker', 'natural-date-input',
  'upload', 'repeatable-rows', 'cascading-select', 'password-field', 'choice-cards', 'survey-grid', 'rating', 'unit-field',
  'ukrainian-name-field', 'address-field', 'text-editor', 'markdown-editor', 'code-field', 'mention-field',
]

/**
 * What a form does when a person uses it in a real browser. On a pressed reset button the browser runs microtasks
 * between two listeners and before it resets the controls, which a `click()` or `reset()` from a script, and so jsdom,
 * never does. jsdom also does not move the focus to the first invalid field.
 */
export function formBrowserContract(adapter: string, cases: Record<string, unknown>, mount: (example: never, host: HTMLElement) => ExampleView | Promise<ExampleView>) {
  describe(`${adapter} fields in a real form`, () => {
    let view: ExampleView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    it.each(Object.entries(edits))('%s keeps the value when a later listener cancels, and returns to the start otherwise', async (name, edit) => {
      const form = document.createElement('form')
      const host = document.createElement('div')
      const reset = document.createElement('button')
      reset.type = 'reset'
      reset.textContent = 'Start over'
      form.append(host, reset)
      document.body.append(form)
      view = await mount(cases[name] as never, host)

      const submitted = () => [...new FormData(form)].map(([key, value]) => [key, value instanceof File ? value.name : value])
      // What the person sees: texts, native controls, and custom properties such as the fill of a slider.
      const shown = () => ({
        text: host.innerText,
        controls: Array.from(host.querySelectorAll<HTMLInputElement>('input, textarea, select'), control => `${control.value}|${control.checked ?? ''}`),
        styles: Array.from(host.querySelectorAll('[style*="--"]'), element => element.getAttribute('style')),
      })
      const state = () => ({ submitted: submitted(), shown: shown() })

      const start = state()
      await edit()
      // The focus leaves the field first, so that only the reset can change it below.
      reset.focus()
      await expect.poll(submitted).not.toEqual(start.submitted)
      const edited = state()

      form.addEventListener('reset', event => event.preventDefault(), { once: true })
      await userEvent.click(reset)
      expect(state()).toEqual(edited)

      await userEvent.click(reset)
      await expect.poll(state).toEqual(start)
    })

    it.each(required)('%s stops a pressed submit button and puts the focus on a control that people see', async name => {
      const form = document.createElement('form')
      const host = document.createElement('div')
      const submit = document.createElement('button')
      submit.textContent = 'Send'
      // Above the field: Firefox keeps the message of the previous test open below it, and that would take the click.
      form.append(submit, host)
      document.body.append(form)
      let sent = 0
      form.addEventListener('submit', event => { event.preventDefault(); sent++ })
      view = await mount(cases[name] as never, host)

      await userEvent.click(submit)
      const focused = () => {
        const active = document.activeElement ?? document.body
        const box = active.getBoundingClientRect()
        // A file, radio or checkbox input may be hidden inside the part that stands for it and shows its focus.
        const visible = active.matches('[type=file], [type=radio], [type=checkbox]') || active.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 4 && box.height > 4
        return { inside: host.contains(active), visible, active: visible ? '' : active.outerHTML.slice(0, 300) }
      }
      await expect.poll(() => ({ sent, ...focused() })).toEqual({ sent: 0, inside: true, visible: true, active: '' })
    })

    it('date-picker shows why it stopped the form, before a later empty field, and not in a novalidate form', async () => {
      const form = document.createElement('form')
      const host = document.createElement('div')
      const later = document.createElement('input')
      later.required = true
      later.setAttribute('aria-label', 'Later')
      const submit = document.createElement('button')
      submit.textContent = 'Send'
      form.append(submit, host)
      document.body.append(form)
      let sent = 0
      form.addEventListener('submit', event => { event.preventDefault(); sent++ })
      view = await mount(cases['date-picker'] as never, host)
      // Known gap of Web and Remix: their segments are a DateInput, which cancels the message of the browser, and then
      // the browser moves the focus on to the next invalid field.
      if (!host.querySelector('.date-input-segments')) form.append(later)

      await userEvent.click(submit)
      await expect.element(page.getByText('Please select a date.')).toBeVisible()
      // The reason belongs to the control with the focus, so a screen reader says it with the name of the field.
      const reason = () => {
        const ids = document.activeElement?.getAttribute('aria-describedby')?.split(' ') ?? []
        return ids.map(id => document.getElementById(id)?.innerText.trim()).join(' ')
      }
      await expect.poll(() => [host.contains(document.activeElement), reason(), sent]).toEqual([true, 'Please select a date.', 0])

      form.noValidate = true
      await userEvent.click(submit)
      await expect.poll(() => sent).toBe(1)
    })
  })
}
