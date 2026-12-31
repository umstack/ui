import { afterEach, describe, expect, it } from 'vitest'
import {
  chooseInSelect,
  chooseMenuItem,
  chooseRadio,
  closeDialog,
  fillField,
  getFieldError,
  getOpenDialog,
  openDialog,
  pickDate,
  submitForm,
  toggleCheckbox,
  toggleSwitch,
} from '../testing.js'

// `test-support/testing-examples-contract.ts` runs every helper on the real components of all seven adapters.
// These tests are about what a person cannot do, and about the events that a person causes.

afterEach(() => document.body.replaceChildren())

function mountHtml(html: string): HTMLDivElement {
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.append(root)
  return root
}

function record(root: Element, ...types: string[]): string[] {
  const events: string[] = []
  for (const type of types) {
    root.addEventListener(type, event => {
      const detail = event instanceof KeyboardEvent ? ` ${event.key}` : event instanceof InputEvent ? ` ${event.data}` : ''
      events.push(`${type}${detail}`)
    }, true)
  }
  return events
}

describe('finding a control', () => {
  it('reads labels in any language, without icons, case, or the kind of apostrophe', async () => {
    const root = mountHtml(`
      <label><input type="checkbox" name="a"><span aria-hidden="true">★</span> Зберегти в пам’яті</label>
      <span id="group">Мова</span><span id="part">листа</span>
      <input aria-labelledby="group part" aria-label="Language">
    `)
    expect(await toggleCheckbox(root, "зберегти в пам'яті")).toBe(true)
    await fillField(root, 'українська', { label: 'Мова листа' })
    expect(root.querySelector<HTMLInputElement>('[aria-label]')!.value).toBe('українська')
  })

  it('prefers the equal text and refuses to guess between several', async () => {
    const root = mountHtml(`
      <label><input name="a"> Email</label>
      <label><input name="b"> Email for invoices</label>
      <label><input name="c"> Email of the manager</label>
    `)
    expect((await fillField(root, 'x', { label: 'Email' })).name).toBe('a')
    expect((await fillField(root, 'x', { label: 'invoices' })).name).toBe('b')
    await expect(fillField(root, 'x', { label: /email (for|of)/i })).rejects.toThrow('2 of them fit ("Email for invoices", "Email of the manager")')
    await expect(fillField(root, 'x')).rejects.toThrow('Field is not clear: 3 of them fit')
    await expect(fillField(root, 'x', { label: 'Телефон' })).rejects.toThrow('Field "Телефон" not found. Available: "Email", "Email for invoices", "Email of the manager".')
    await expect(fillField(mountHtml(''), 'x', { label: 'Email' })).rejects.toThrow('There is none in the container.')
  })

  it('finds a radio button by its group', async () => {
    const group = (name: string) => `<fieldset><legend>${name}</legend>
      <label><input type="radio" name="${name}" value="yes"> Так</label><label><input type="radio" name="${name}" value="no"> Ні</label></fieldset>`
    const root = mountHtml(group('Сніданок') + group('Трансфер'))
    await expect(chooseRadio(root, 'Так')).rejects.toThrow('2 of them fit')
    await chooseRadio(root, 'Так', { label: 'Трансфер' })
    expect([...root.querySelectorAll<HTMLInputElement>(':checked')].map(input => input.name)).toEqual(['Трансфер'])
  })
})

describe('what a person cannot use', () => {
  it.each([
    ['is hidden', '<div hidden>', '</div>'],
    ['is hidden', '<div style="display: none">', '</div>'],
    ['is hidden', '<div style="visibility: hidden">', '</div>'],
    ['is hidden', '<div aria-hidden="true">', '</div>'],
    ['is hidden', '<details><summary>More</summary>', '</details>'],
    ['is hidden', '<div popover>', '</div>'],
    ['is hidden', '<dialog>', '</dialog>'],
    ['is disabled', '<fieldset disabled>', '</fieldset>'],
    ['is disabled', '<div aria-disabled="true">', '</div>'],
    ['is inert', '<div inert>', '</div>'],
    ['is behind an open modal dialog', '<dialog open aria-modal="true"></dialog>', ''],
  ])('says that a control %s in %s', async (reason, before, after) => {
    const root = mountHtml(`${before}
      <label>Name <input name="name"></label>
      <label><input type="checkbox"> Terms</label>
      <label>City <select><option>Kyiv</option><option>Lviv</option></select></label>
      ${after}`)
    const events = record(root, 'pointerdown', 'focus', 'input', 'change', 'click')
    await expect(fillField(root, 'Olena', { label: 'Name' })).rejects.toThrow(reason)
    await expect(toggleCheckbox(root, 'Terms', { checked: true })).rejects.toThrow(reason)
    // Also when it already has the wanted state.
    await expect(toggleCheckbox(root, 'Terms', { checked: false })).rejects.toThrow(reason)
    await expect(chooseInSelect(root, 'Lviv')).rejects.toThrow(reason)
    expect(events).toEqual([])
    expect(root.querySelector('input')!.value).toBe('')
  })

  it('uses a control in the legend of a disabled fieldset and in an open details', async () => {
    const root = mountHtml(`
      <fieldset disabled><legend><label><input type="checkbox"> Delivery</label></legend></fieldset>
      <details open><summary>More</summary><label><input type="checkbox"> Gift</label></details>
    `)
    expect(await toggleCheckbox(root, 'Delivery')).toBe(true)
    expect(await toggleCheckbox(root, 'Gift')).toBe(true)
  })

  it('does not change a read-only field or pass its length', async () => {
    const root = mountHtml('<input aria-label="Code" maxlength="4"><input aria-label="Number" readonly value="7"><input aria-label="Day" type="date">')
    await expect(fillField(root, '12345', { label: 'Code' })).rejects.toThrow('Field "Code" takes at most 4 characters, but the text has 5.')
    await expect(fillField(root, '8', { label: 'Number' })).rejects.toThrow('Field "Number" is read-only.')
    await expect(fillField(root, 'one\ntwo', { label: 'Code' })).rejects.toThrow('cannot have a line break')
    await expect(fillField(root, '2026-02-30', { label: 'Day' })).rejects.toThrow('does not accept "2026-02-30"')
    expect([...root.querySelectorAll('input')].map(input => input.value)).toEqual(['', '7', ''])
  })

  it('does not choose a disabled option, also in a disabled group', async () => {
    const root = mountHtml(`<select aria-label="Місто"><option value="kyiv">Київ</option>
      <option disabled>Одеса</option><optgroup label="Закрито" disabled><option>Харків</option></optgroup></select>`)
    await expect(chooseInSelect(root, 'Одеса')).rejects.toThrow('Option "Одеса" is disabled.')
    await expect(chooseInSelect(root, 'Харків')).rejects.toThrow('Option "Харків" is disabled.')
  })

  it('fails when the page does not follow the action', async () => {
    const root = mountHtml(`
      <button role="switch" aria-checked="false">Dark mode</button>
      <button>Open</button>
      <button aria-haspopup="menu" aria-controls="menu" aria-expanded="false">Actions</button>
      <div id="menu" role="menu" hidden><button role="menuitem">Copy</button></div>
    `)
    await expect(toggleSwitch(root, 'Dark mode', { checked: true })).rejects.toThrow('Switch "Dark mode" was pressed but is still off.')
    await expect(openDialog(root, 'Open')).rejects.toThrow('Button "Open" was pressed but no dialog opened.')
    await expect(chooseMenuItem(root, 'Copy')).rejects.toThrow('The menu did not open for "Copy".')
  })

  it('notices a field that loses the focus while a person types', async () => {
    const root = mountHtml('<input aria-label="Name">')
    root.addEventListener('input', event => (event.target as HTMLElement).blur())
    await expect(fillField(root, 'Ян', { label: 'Name' })).rejects.toThrow('Field "Name" lost the focus while the text was typed.')
  })
})

describe('the events of a person', () => {
  it('presses with the pointer and moves the focus', async () => {
    const root = mountHtml('<input aria-label="Name"><label><input type="checkbox"> Terms</label>')
    await fillField(root, 'Я', { label: 'Name' })
    const events = record(root, 'pointerdown', 'mousedown', 'change', 'blur', 'focus', 'pointerup', 'mouseup', 'click')
    await toggleCheckbox(root, 'Terms')
    // The field that was typed in reports its change when the focus leaves it.
    expect(events).toEqual(['pointerdown', 'mousedown', 'change', 'blur', 'focus', 'pointerup', 'mouseup', 'click', 'change'])
  })

  it('types over the old text key by key and sends change on leaving', async () => {
    const root = mountHtml('<input aria-label="Name" value="Іван">')
    const values: string[] = []
    root.addEventListener('input', event => values.push((event.target as HTMLInputElement).value))
    const events = record(root, 'keydown', 'beforeinput', 'input', 'keyup', 'change', 'blur')
    await fillField(root, 'Єва', { label: 'Name', blur: true })
    expect(values).toEqual(['Є', 'Єв', 'Єва'])
    expect(events).toEqual([
      'keydown Є', 'beforeinput Є', 'input Є', 'keyup Є',
      'keydown в', 'beforeinput в', 'input в', 'keyup в',
      'keydown а', 'beforeinput а', 'input а', 'keyup а',
      'change', 'blur',
    ])
  })

  it('leaves out a character that the page rejects', async () => {
    const root = mountHtml('<input aria-label="Keys"><input aria-label="Text">')
    root.addEventListener('keydown', event => { if (event.key === '-') event.preventDefault() })
    root.addEventListener('beforeinput', event => { if (event.data === 'x') event.preventDefault() })
    expect((await fillField(root, '1-2x3', { label: 'Keys' })).value).toBe('123')
  })

  it('types decimals and a sign in a number field, and clears it', async () => {
    const root = mountHtml('<input aria-label="Amount" type="number" step="any" value="5">')
    const field = await fillField(root, '-12.50', { label: 'Amount' })
    expect(field.value).toBe('-12.50')
    await fillField(root, '', { label: 'Amount' })
    expect(field.value).toBe('')
  })

  it('waits for the framework after every key', async () => {
    const root = mountHtml('<input aria-label="Code">')
    const seen: string[] = []
    const field = root.querySelector('input')!
    await fillField(root, 'ab', { label: 'Code', flush: () => { seen.push(field.value) } })
    expect(seen).toEqual(['', 'a', 'ab'])
  })
})

describe('dates', () => {
  it('rejects a date that does not exist and stops at the last month', async () => {
    const root = mountHtml(`<div class="calendar" role="group" aria-label="Дата">
      <button class="calendar-nav-button">‹</button><button class="calendar-nav-button" disabled>›</button>
      <button data-date="2026-03-10">10</button><button data-date="2026-03-11" data-unavailable="true">11</button></div>`)
    await expect(pickDate(root, '2026-02-30')).rejects.toThrow('does not exist')
    await expect(pickDate(root, '30.03.2026')).rejects.toThrow('expects an ISO date')
    await expect(pickDate(root, '2026-04-10')).rejects.toThrow('the button for the next month is disabled')
    await expect(pickDate(root, '2026-02-10', { maxMonthSteps: 2 })).rejects.toThrow('not in the calendar after 2 month steps')
    await expect(pickDate(root, '2026-03-11')).rejects.toThrow('Date 2026-03-11 is unavailable.')
    expect(await pickDate(root, new Date(2026, 2, 10), { label: 'дата' })).toBe('2026-03-10')
  })

  it('fills the date field of the browser', async () => {
    const root = mountHtml('<label>Birthday <input type="date"></label>')
    const events = record(root, 'input', 'change')
    expect(await pickDate(root, { year: 2024, month: 2, day: 29 }, { label: 'Birthday' })).toBe('2024-02-29')
    expect(root.querySelector('input')!.value).toBe('2024-02-29')
    expect(events).toEqual(['input null', 'change'])
  })
})

describe('dialogs, forms and errors', () => {
  it('finds the closing button of a dialog by any text, and says when there is none', async () => {
    const root = mountHtml('<dialog open><button>Скасувати</button></dialog>')
    root.querySelector('button')!.addEventListener('click', () => root.querySelector('dialog')!.removeAttribute('open'))
    await expect(closeDialog(root, { method: 'button' })).rejects.toThrow('has no close button')
    await closeDialog(root, { button: 'Скасувати' })
    expect(getOpenDialog(root)).toBeNull()
    await expect(closeDialog(root)).rejects.toThrow('No open dialog found.')
  })

  it('submits with a button that a person can press', async () => {
    const root = mountHtml('<form><button name="draft">Чернетка</button><button name="send">Надіслати</button></form>')
    const submitters: string[] = []
    root.addEventListener('submit', event => {
      event.preventDefault()
      submitters.push((event.submitter as HTMLButtonElement).name)
    })
    await submitForm(root)
    await submitForm(root, { button: 'Надіслати' })
    expect(submitters).toEqual(['draft', 'send'])
    for (const button of root.querySelectorAll('button')) button.disabled = true
    await expect(submitForm(root)).rejects.toThrow('Submit button "Чернетка" is disabled.')
  })

  it('reads the error of one field and not that of its neighbour', () => {
    const root = mountHtml(`
      <label for="a">Ім’я</label><input id="a" aria-describedby="hint"><p id="hint">Як у паспорті</p>
      <label for="b">Пошта</label><input id="b" aria-invalid="true" aria-describedby="b-hint b-error">
      <p id="b-hint">Робоча адреса</p><p id="b-error" class="input-error">Немає знака @</p>
    `)
    expect(getFieldError(root, "Ім'я")).toBe('')
    expect(getFieldError(root, 'Пошта')).toBe('Немає знака @')
    expect(getFieldError(root)).toBe('Немає знака @')
    expect(() => getFieldError(root, 'Телефон')).toThrow('Field "Телефон" not found.')
  })
})
