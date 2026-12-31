import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  chooseInAutocomplete,
  chooseInSelect,
  chooseMenuItem,
  chooseRadio,
  closeDialog,
  dismissToast,
  fillField,
  fillMoneyField,
  fillOtp,
  getOpenDialog,
  getToasts,
  openDialog,
  pickDate,
  resetForm,
  selectTab,
  submitForm,
  toggleAccordionItem,
  toggleCheckbox,
  toggleSwitch,
} from '../src/testing.js'
import { prepareParityPage, type HtmlParityHarness } from './html-parity.js'

type Scenario = (container: HTMLElement, flush: () => void | Promise<void>, adapter: string) => Promise<void>

const valueOf = (container: HTMLElement, selector: string) => container.querySelector<HTMLInputElement>(selector)!.value

/** One use of every helper, by the documented example it works on. */
const scenarios: Record<string, Scenario> = {
  select: async (container, flush) => {
    expect(await chooseInSelect(container, 'Lviv', { label: 'Campus', flush })).toBe('lviv')
    expect(valueOf(container, 'select')).toBe('lviv')
    await expect(chooseInSelect(container, 'Одеса', { flush })).rejects.toThrow('Option "Одеса" not found. Available: "Choose a campus", "Kyiv", "Lviv".')
  },
  calendar: async (container, flush) => {
    expect(await pickDate(container, '2026-11-20', { label: 'Travel dates', flush })).toBe('2026-11-20')
    expect(container.querySelector('[data-date="2026-11-20"]')!.getAttribute('data-selected')).toBe('true')
  },
  'date-picker': async (container, flush) => {
    // Two adapters have a field to type in, which takes any date and reports it as invalid.
    if (!container.querySelector('.date-input-segment')) {
      await expect(pickDate(container, '2026-10-21', { flush })).rejects.toThrow('Date 2026-10-21 is disabled.')
    }
    expect(await pickDate(container, '2026-09-15', { label: 'Booking date', flush })).toBe('2026-09-15')
    expect(valueOf(container, 'input[name="booking"]')).toBe('2026-09-15')
  },
  'date-input': async (container, flush) => {
    expect(await pickDate(container, '2028-02-29', { label: 'Start date', flush })).toBe('2028-02-29')
    expect(valueOf(container, 'input[name="startDate"]')).toBe('2028-02-29')
  },
  autocomplete: async (container, flush) => {
    expect(await chooseInAutocomplete(container, 'Lviv', { label: 'Home city', flush })).toBe('Lviv')
    expect(valueOf(container, 'input[role="combobox"]')).toBe('Lviv')
    await expect(chooseInAutocomplete(container, 'Одеса', { flush })).rejects.toThrow(/no suggestions|not found/)
  },
  'multi-autocomplete': async (container, flush) => {
    expect(await chooseInAutocomplete(container, 'Lviv', { label: 'Destinations', flush })).toBe('Lviv')
    expect(await chooseInAutocomplete(container, 'Kyiv', { label: 'Destinations', flush })).toBe('Kyiv')
    expect([...container.querySelectorAll<HTMLInputElement>('input[name="destinations"]')].map(input => input.value)).toEqual(['lviv', 'kyiv'])
  },
  tabs: async (container, flush, adapter) => {
    if (['vue', 'svelte', 'angular'].includes(adapter)) {
      // Here the application owns the selected tab, and this example never changes it.
      await expect(selectTab(container, 'Schedule', { flush })).rejects.toThrow('Tab "Schedule" was pressed but is not selected.')
      return
    }
    const panel = await selectTab(container, 'Schedule', { flush })
    expect(panel!.textContent).toContain('Sessions and deadlines')
    expect(panel!.hidden).toBe(false)
  },
  checkbox: async (container, flush) => {
    expect(await toggleCheckbox(container, 'Send weekly course updates', { checked: true, flush })).toBe(true)
    expect(await toggleCheckbox(container, 'weekly course', { flush })).toBe(false)
  },
  switch: async (container, flush) => {
    expect(await toggleSwitch(container, 'Course notifications', { checked: true, flush })).toBe(true)
    expect(container.querySelector<HTMLInputElement>('[role="switch"]')!.checked).toBe(true)
  },
  'radio-group': async (container, flush) => {
    expect(await chooseRadio(container, 'In person', { label: 'Class format', flush })).toBe('in-person')
  },
  dropdown: async (container, flush) => {
    expect((await chooseMenuItem(container, 'View course', { trigger: 'Course actions', flush })).textContent).toContain('View course')
    await expect(chooseMenuItem(container, 'Archive course', { flush })).rejects.toThrow('Menu item "Archive course" is disabled.')
  },
  menu: async (container, flush) => {
    expect((await chooseMenuItem(container, 'Rename file', { flush })).textContent).toContain('Rename file')
  },
  'input-otp': async (container, flush) => {
    expect(await fillOtp(container, '482915', { flush })).toBe('482915')
    await expect(fillOtp(container, '4829150', { flush })).rejects.toThrow('takes 6 characters, but the code has 7')
    await expect(fillOtp(container, 'код', { flush })).rejects.toThrow('did not accept "к" in box 1')
  },
  'money-field': async (container, flush) => {
    await fillMoneyField(container, '98765,4', { label: 'Course price', currency: 'USD', flush })
    expect(valueOf(container, 'input[name="price"]')).toBe('98765.40')
    expect(valueOf(container, 'input[name="currency"]')).toBe('USD')
    await expect(fillMoneyField(container, '1', { currency: 'GBP', flush })).rejects.toThrow('Option "GBP" not found')
  },
  accordion: async (container, flush) => {
    expect(await toggleAccordionItem(container, 'Assessment', { flush })).toBe(true)
    expect(await toggleAccordionItem(container, 'Assessment', { flush })).toBe(false)
  },
  input: async (container, flush) => {
    await fillField(container, 'olena@example.com', { label: 'Work email', blur: true, flush })
    expect(valueOf(container, 'input[name="email"]')).toBe('olena@example.com')
    await fillField(container, '', { flush })
    expect(valueOf(container, 'input[name="email"]')).toBe('')
  },
  textarea: async (container, flush) => {
    await fillField(container, 'Дякую,\nпам’ятатиму', { label: 'Feedback', flush })
    expect(valueOf(container, 'textarea')).toBe('Дякую,\nпам’ятатиму')
  },
  'number-input': async (container, flush) => {
    await fillField(container, '12', { label: 'Credits', blur: true, flush })
    expect(valueOf(container, 'input[name="credits"]')).toBe('12')
  },
  'masked-input': async (container, flush) => {
    await fillField(container, '09021984', { label: 'Дата народження', blur: true, flush })
    expect(valueOf(container, 'input[placeholder="ДД.ММ.РРРР"]')).toBe('09.02.1984')
  },
  form: async (container, flush) => {
    const submitted: string[] = []
    container.addEventListener('submit', event => {
      event.preventDefault()
      submitted.push(String(new FormData(event.target as HTMLFormElement).get('query')))
    })
    await submitForm(container, { flush })
    expect(submitted).toEqual([])
    await fillField(container, 'Алгебра', { label: 'Course title', flush })
    await submitForm(container, { button: 'Search', flush })
    expect(submitted).toEqual(['Алгебра'])
    await resetForm(container, { flush })
    expect(valueOf(container, 'input[name="query"]')).toBe('')
  },
  toaster: async (container, flush) => {
    container.querySelector('button')!.click()
    await flush()
    expect(getToasts(container)).toHaveLength(1)
    await dismissToast(container, 'Saved', { flush })
    expect(getToasts(container)).toHaveLength(0)
    await expect(dismissToast(container, 'Saved', { flush })).rejects.toThrow('Toast "Saved" not found.')
  },
}

/** These need a native modal dialog. */
const dialogScenarios: Record<string, Scenario> = {
  modal: async (container, flush) => {
    const dialog = await openDialog(container, 'Open modal', { flush })
    expect(dialog.textContent).toContain('Enrollment closes on Friday.')
    await expect(openDialog(container, 'Open modal', { flush })).rejects.toThrow('is behind an open modal dialog')
    await closeDialog(container, { method: 'button', flush })
    expect(getOpenDialog(container)).toBeNull()
    await openDialog(container, undefined, { flush })
    await closeDialog(container, { method: 'escape', flush })
    expect(getOpenDialog(container)).toBeNull()
  },
  drawer: async (container, flush) => {
    await openDialog(container, 'Open drawer', { flush })
    await closeDialog(container, { method: 'button', flush })
    expect(getOpenDialog(container)).toBeNull()
  },
  'alert-dialog': async (container, flush) => {
    await openDialog(container, 'Review removal', { flush })
    await expect(closeDialog(container, { method: 'escape', flush })).rejects.toThrow('stayed open after the Escape key')
    await closeDialog(container, { button: 'Remove draft', flush })
    expect(getOpenDialog(container)).toBeNull()
  },
}

/** Runs the helpers of `@umstack/core/testing` on the documented examples, in plain jsdom and with popovers and dialogs. */
export function testingExamplesContract<Module>(
  adapter: string,
  cases: Record<string, unknown>,
  mount: (example: Module) => HtmlParityHarness | Promise<HtmlParityHarness>,
) {
  // `pnpm html-parity:update` only collects HTML.
  describe.skipIf(process.env.UMSTACK_HTML_PARITY_OUT).each([
    { where: 'plain jsdom', topLayer: false, tests: scenarios },
    { where: 'a page with popovers and dialogs', topLayer: true, tests: { ...scenarios, ...dialogScenarios } },
  ])(`${adapter} test helpers in $where`, ({ topLayer, tests }) => {
    let mounted: HtmlParityHarness | undefined

    beforeEach(() => prepareParityPage({ topLayer }))
    afterEach(async () => {
      await mounted?.destroy()
      mounted = undefined
    })

    it.each(Object.entries(tests))('%s', async (name, scenario) => {
      expect.hasAssertions()
      mounted = await mount(cases[name] as Module)
      const { container, flush } = mounted
      await flush()
      await scenario(container, flush, adapter)
    })
  })
}
