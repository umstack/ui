import { afterEach, describe, expect, it, vi } from 'vitest'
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
  getFieldError,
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
} from '../testing.js'

afterEach(() => {
  document.body.replaceChildren()
})

function mountHtml(html: string): HTMLDivElement {
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.append(root)
  return root
}

describe('@umstack/core/testing helpers', () => {
  it('chooses an option in native <select> by label, value, regex, or Ukrainian text and rejects disabled/missing options', async () => {
    const root = mountHtml(`
      <label for="city">Місто</label>
      <select id="city" class="select-native" name="city">
        <option value="">Оберіть місто</option>
        <option value="kyiv">Київ</option>
        <option value="lviv">Львів</option>
        <option value="odesa" disabled>Одеса</option>
      </select>
    `)
    const select = root.querySelector('select')!
    const events: string[] = []
    select.addEventListener('change', () => events.push(select.value))

    expect(await chooseInSelect(root, 'Київ', { label: 'Місто' })).toBe('kyiv')
    expect(await chooseInSelect(root, /львів/i)).toBe('lviv')
    expect(await chooseInSelect(root, 'kyiv')).toBe('kyiv')
    expect(events).toEqual(['kyiv', 'lviv', 'kyiv'])

    await expect(chooseInSelect(root, 'Одеса')).rejects.toThrow(/disabled/i)
    await expect(chooseInSelect(root, 'Харків')).rejects.toThrow(/Available options.*Київ/)
  })

  it('picks a date from a Calendar grid by navigating months and rejects invalid or unavailable dates', async () => {
    const root = document.createElement('div')
    document.body.append(root)
    let month = 3 // March 2026
    let selected = ''

    function render() {
      const ym = `2026-${String(month).padStart(2, '0')}`
      root.innerHTML = `
        <div class="calendar" role="group" aria-label="Дата зустрічі">
          <button type="button" aria-label="Previous month">‹</button>
          <button type="button" aria-label="Next month">›</button>
          <button type="button" class="calendar-day" data-date="${ym}-10">10</button>
          <button type="button" class="calendar-day" data-date="${ym}-15">15</button>
          <button type="button" class="calendar-day" data-date="${ym}-20" data-unavailable="true" aria-disabled="true">20</button>
        </div>
      `
      root.querySelector('button[aria-label="Previous month"]')!.addEventListener('click', () => { month--; render() })
      root.querySelector('button[aria-label="Next month"]')!.addEventListener('click', () => { month++; render() })
      for (const btn of root.querySelectorAll<HTMLButtonElement>('.calendar-day')) {
        btn.addEventListener('click', () => { selected = btn.dataset.date ?? '' })
      }
    }
    render()

    expect(await pickDate(root, '2026-05-15', { label: 'Дата зустрічі' })).toBe('2026-05-15')
    expect(selected).toBe('2026-05-15')

    expect(await pickDate(root, { year: 2026, month: 2, day: 10 })).toBe('2026-02-10')
    expect(selected).toBe('2026-02-10')

    await expect(pickDate(root, '2026-02-20')).rejects.toThrow(/unavailable|disabled/i)
    await expect(pickDate(root, '2026-02-30')).rejects.toThrow(/does not exist/i)
    await expect(pickDate(root, 'not-a-date')).rejects.toThrow(/ISO date/i)
  })

  it('picks a date via segmented DateInput and native <input type="date">', async () => {
    const segRoot = mountHtml(`
      <div class="date-input">
        <input class="date-input-segment" data-segment="day" />
        <input class="date-input-segment" data-segment="month" />
        <input class="date-input-segment" data-segment="year" />
      </div>
    `)
    expect(await pickDate(segRoot, '2026-11-09')).toBe('2026-11-09')
    expect(segRoot.querySelector<HTMLInputElement>('[data-segment="year"]')!.value).toBe('2026')
    expect(segRoot.querySelector<HTMLInputElement>('[data-segment="month"]')!.value).toBe('11')
    expect(segRoot.querySelector<HTMLInputElement>('[data-segment="day"]')!.value).toBe('09')

    const nativeRoot = mountHtml(`<label for="bd">Birthday</label><input id="bd" type="date" />`)
    expect(await pickDate(nativeRoot, new Date(2026, 6, 4), { label: 'Birthday' })).toBe('2026-07-04')
    expect(nativeRoot.querySelector('input')!.value).toBe('2026-07-04')
  })

  it('drives Autocomplete, Tabs, Checkbox, Switch, Radio, Menu, Accordion, Dialog, OTP, MoneyField, Form, and Toast', async () => {
    const root = mountHtml(`
      <form>
        <label for="ac">Country</label>
        <input id="ac" role="combobox" aria-controls="ac-list" aria-expanded="false" />
        <div id="ac-list" role="listbox">
          <div role="option" data-value="ua">Ukraine</div>
          <div role="option" data-value="pl">Poland</div>
        </div>

        <div role="tablist">
          <button type="button" role="tab" data-key="overview" aria-controls="panel-overview" aria-selected="true">Overview</button>
          <button type="button" role="tab" data-key="api" aria-controls="panel-api" aria-selected="false">API</button>
        </div>
        <div id="panel-overview" role="tabpanel">Overview panel</div>
        <div id="panel-api" role="tabpanel" hidden>API panel</div>

        <label><input type="checkbox" name="terms" /> Accept terms</label>
        <label><input type="checkbox" role="switch" name="dark" /> Dark mode</label>
        <label><input type="radio" name="plan" value="pro" /> Pro</label>
        <label><input type="radio" name="plan" value="team" /> Team</label>

        <button type="button" aria-haspopup="menu" aria-controls="menu-1" aria-expanded="false">Actions</button>
        <div id="menu-1" role="menu"><button type="button" role="menuitem">Duplicate</button></div>

        <details><summary>Shipping</summary><p>Details</p></details>

        <label for="email">Email</label>
        <input id="email" name="email" aria-invalid="true" aria-describedby="email-err" />
        <span id="email-err" class="input-error">Invalid email</span>

        <select class="money-field-currency" aria-label="Currency"><option value="UAH">UAH</option><option value="USD">USD</option></select>
        <label for="amt">Amount</label>
        <input id="amt" class="money-field-input" inputmode="decimal" />

        <div class="input-otp">
          <input class="input-otp-slot" maxlength="1" />
          <input class="input-otp-slot" maxlength="1" />
          <input class="input-otp-slot" maxlength="1" />
          <input class="input-otp-slot" maxlength="1" />
        </div>
      </form>
      <button type="button" id="open-dlg">Open modal</button>
      <dialog id="dlg"><button type="button" data-dialog-close>Close</button><p>Hello</p></dialog>
      <div class="toast" role="status"><span>Saved</span><button type="button" class="toast-close" aria-label="Close">×</button></div>
    `)

    const onMenu = vi.fn()
    root.querySelector('[role="menuitem"]')!.addEventListener('click', onMenu)
    const onSubmit = vi.fn(event => event.preventDefault())
    root.querySelector('form')!.addEventListener('submit', onSubmit)
    const dialog = root.querySelector<HTMLDialogElement>('#dlg')!
    root.querySelector('#open-dlg')!.addEventListener('click', () => { dialog.setAttribute('open', '') })
    root.querySelector('[data-dialog-close]')!.addEventListener('click', () => { dialog.removeAttribute('open') })
    root.querySelector('.toast-close')!.addEventListener('click', e => (e.currentTarget as HTMLElement).closest('.toast')!.remove())

    expect(await chooseInAutocomplete(root, 'Ukraine', { label: 'Country' })).toBe('ua')
    const panel = await selectTab(root, 'API')
    expect(panel?.id).toBe('panel-api')

    expect(await toggleCheckbox(root, 'Accept terms', { checked: true })).toBe(true)
    expect(await toggleCheckbox(root, 'Accept terms', { checked: true })).toBe(true)
    expect(await toggleSwitch(root, 'Dark mode')).toBe(true)
    expect(await chooseRadio(root, 'Team')).toBe('team')

    await chooseMenuItem(root, 'Duplicate', { trigger: 'Actions' })
    expect(onMenu).toHaveBeenCalledOnce()

    expect(await toggleAccordionItem(root, 'Shipping')).toBe(true)

    await fillField(root, 'test@example.com', { label: 'Email', blur: true })
    expect(getFieldError(root, 'Email')).toBe('Invalid email')

    expect(await fillMoneyField(root, '1250.50', { label: 'Amount', currency: 'USD' })).toBe('1250.50')
    expect(root.querySelector<HTMLSelectElement>('.money-field-currency')!.value).toBe('USD')

    expect(await fillOtp(root, '4829')).toBe('4829')

    await submitForm(root)
    expect(onSubmit).toHaveBeenCalledOnce()
    await resetForm(root)
    expect(root.querySelector<HTMLInputElement>('#email')!.value).toBe('')

    const opened = await openDialog(root, 'Open modal')
    expect(opened).toBe(dialog)
    expect(getOpenDialog(root)).toBe(dialog)
    await closeDialog(root)
    expect(getOpenDialog(root)).toBeNull()

    expect(getToasts(root)).toHaveLength(1)
    expect(await dismissToast(root, 'Saved')).toBe(true)
    expect(getToasts(root)).toHaveLength(0)
  })
})
