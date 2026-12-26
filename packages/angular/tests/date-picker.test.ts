import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UmDatePicker } from '../dist/date-picker.js'

const cleanups: Array<() => void> = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  await Promise.resolve()
  app.tick()
  cleanups.push(() => {
    ref.destroy()
    app.destroy()
  })
  return { app, host, ref }
}

describe('Angular UmDatePicker', () => {
  it('opens and closes calendar popover, navigates months, selects a date, and focuses the input', async () => {
    const selected = signal('2026-05-10')
    const changes: string[] = []

    class Host {
      selected = selected
      onChange = (value: string) => {
        changes.push(value)
        selected.set(value)
      }
    }
    Component({
      standalone: true,
      imports: [UmDatePicker],
      template: `
        <form>
          <um-date-picker
            name="dueDate"
            label="Due date"
            description="Pick a deadline"
            [value]="selected()"
            (valueChange)="onChange($event)"
          />
        </form>
      `,
    })(Host)

    const { app, host } = await render(Host)
    const form = host.querySelector('form')!
    const wrapper = host.querySelector<HTMLElement>('.date-picker-wrapper')!
    const input = host.querySelector<HTMLInputElement>('input.date-picker-input')!
    const label = host.querySelector<HTMLLabelElement>('label.date-picker-label')!
    const trigger = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')!
    const popover = host.querySelector<HTMLElement>('.date-picker-popover')!

    expect(label.htmlFor).toBe(input.id)
    expect(input.readOnly).toBe(true)
    expect(input.value).toBe('2026-05-10')
    expect(new FormData(form).get('dueDate')).toBe('2026-05-10')
    expect(trigger.getAttribute('aria-controls')).toBe(popover.id)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(popover.getAttribute('role')).toBe('dialog')
    expect(wrapper.dataset.open).toBeUndefined()
    expect(host.querySelectorAll('.date-picker-calendar-day')).toHaveLength(0)

    // Open calendar via selector button
    trigger.click()
    app.tick()
    expect(wrapper.dataset.open).toBe('true')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const initialTitle = host.querySelector('.date-picker-calendar-title')?.textContent?.trim()
    expect(initialTitle).toContain('2026')
    expect(host.querySelector<HTMLButtonElement>('[aria-label="2026-05-10"]')?.dataset.selected).toBe('true')

    // Navigate to next month and back to previous month
    host.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.click()
    app.tick()
    const nextTitle = host.querySelector('.date-picker-calendar-title')?.textContent?.trim()
    expect(nextTitle).not.toBe(initialTitle)
    expect(host.querySelector<HTMLButtonElement>('[aria-label="2026-06-15"]')).not.toBeNull()

    host.querySelector<HTMLButtonElement>('[aria-label="Previous month"]')!.click()
    app.tick()
    expect(host.querySelector('.date-picker-calendar-title')?.textContent?.trim()).toBe(initialTitle)

    // Select a new date
    host.querySelector<HTMLButtonElement>('[aria-label="2026-05-20"]')!.click()
    app.tick()
    expect(changes).toEqual(['2026-05-20'])
    expect(selected()).toBe('2026-05-20')
    expect(input.value).toBe('2026-05-20')
    expect(new FormData(form).get('dueDate')).toBe('2026-05-20')
    expect(wrapper.dataset.open).toBeUndefined()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(input)
  })

  it('enforces min and max date constraints on calendar day buttons', async () => {
    class Host {}
    Component({
      standalone: true,
      imports: [UmDatePicker],
      template: `
        <um-date-picker
          label="Booking"
          defaultValue="2026-05-15"
          min="2026-05-10"
          max="2026-05-20"
        />
      `,
    })(Host)

    const { app, host } = await render(Host)
    const input = host.querySelector<HTMLInputElement>('input.date-picker-input')!
    expect(input.value).toBe('2026-05-15')

    input.click()
    app.tick()

    const beforeMin = host.querySelector<HTMLButtonElement>('[aria-label="2026-05-09"]')!
    const atMin = host.querySelector<HTMLButtonElement>('[aria-label="2026-05-10"]')!
    const atMax = host.querySelector<HTMLButtonElement>('[aria-label="2026-05-20"]')!
    const afterMax = host.querySelector<HTMLButtonElement>('[aria-label="2026-05-21"]')!

    expect(beforeMin.disabled).toBe(true)
    expect(beforeMin.dataset.disabled).toBe('true')
    expect(atMin.disabled).toBe(false)
    expect(atMin.dataset.disabled).toBeUndefined()
    expect(atMax.disabled).toBe(false)
    expect(afterMax.disabled).toBe(true)
    expect(afterMax.dataset.disabled).toBe('true')

    // Selecting a valid in-range boundary date updates value
    atMax.click()
    app.tick()
    expect(input.value).toBe('2026-05-20')
  })

  it('supports clearable button, validation ARIA, and disabled guard preventing calendar open', async () => {
    const date = signal('2026-05-12')
    const disabled = signal(false)
    const errorMessage = signal<string | undefined>(undefined)
    const onSubmit = vi.fn((event: Event) => event.preventDefault())

    class Host {
      date = date
      disabled = disabled
      errorMessage = errorMessage
      onSubmit = onSubmit
    }
    Component({
      standalone: true,
      imports: [UmDatePicker],
      template: `
        <form (submit)="onSubmit($event)">
          <um-date-picker
            name="startDate"
            label="Start date"
            [(value)]="date"
            [clearable]="true"
            [disabled]="disabled()"
            [errorMessage]="errorMessage()"
            [required]="true"
          />
        </form>
      `,
    })(Host)

    const { app, host } = await render(Host)
    const form = host.querySelector('form')!
    const wrapper = host.querySelector<HTMLElement>('.date-picker-wrapper')!
    const input = host.querySelector<HTMLInputElement>('input.date-picker-input')!
    const trigger = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')!

    expect(input.value).toBe('2026-05-12')
    expect(wrapper.dataset.hasValue).toBe('true')
    expect(wrapper.dataset.required).toBe('true')

    // Clear button resets value without submitting form
    const clearBtn = host.querySelector<HTMLButtonElement>('.date-picker-clear-btn')!
    clearBtn.click()
    app.tick()
    expect(date()).toBe('')
    expect(input.value).toBe('')
    expect(new FormData(form).get('startDate')).toBe('')
    expect(onSubmit).not.toHaveBeenCalled()

    // Error state wires aria-invalid and helper
    errorMessage.set('Start date is required')
    app.tick()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(wrapper.dataset.invalid).toBe('true')
    expect(host.querySelector('.date-picker-error')?.textContent?.trim()).toBe('Start date is required')

    // Disabled state disables input/trigger, hides clear button, and blocks opening
    disabled.set(true)
    app.tick()
    expect(input.disabled).toBe(true)
    expect(trigger.disabled).toBe(true)
    expect(wrapper.dataset.disabled).toBe('true')
    expect(host.querySelector('.date-picker-clear-btn')).toBeNull()

    input.click()
    app.tick()
    expect(wrapper.dataset.open).toBeUndefined()
    expect(host.querySelectorAll('.date-picker-calendar-day')).toHaveLength(0)
  })
})
