import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearFormWizardDraft, connectFormWizard, FormWizardState, syncFormWizard } from '../form-wizard.js'
import type { FormWizardBinding, FormWizardOptions, FormWizardStep } from '../form-wizard.js'

function createMemoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
    dump: () => data,
  }
}

const steps: FormWizardStep[] = [
  { id: 'profile', title: 'Профіль' },
  { id: 'address', title: 'Адреса', optional: true },
  { id: 'confirm', title: 'Підтвердження' },
]

const messages = (state: FormWizardState, index: number) => state.view.steps[index]!.errors.map(({ message }) => message)

const connected = (options: FormWizardOptions) => {
  const state = new FormWizardState('fw', options)
  state.connect({})
  return state
}

describe('FormWizardState', () => {
  it('enforces linear validation per step and jumps to the first failing step on submit', () => {
    const state = connected({
      steps,
      validateStep: (stepId, values) => {
        if (stepId === 'profile' && !String(values.fullName ?? '').trim()) return ['Введіть ПІБ.']
        if (stepId === 'confirm' && values.agree !== 'yes') return ['Погодьтеся з умовами.']
        return undefined
      },
    })

    expect(state.goNext()).toEqual({ changed: false, blocked: true, stepId: 'profile' })
    expect(messages(state, 0)).toEqual(['Введіть ПІБ.'])

    state.updateValues({ fullName: 'Олена Коваль' }, 'profile')
    expect(messages(state, 0)).toEqual([])
    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'address' })
    expect(state.view.steps[0]!.completed).toBe(true)

    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'confirm' })
    state.updateValues({ fullName: '' })
    expect(state.submitAll()).toEqual({ valid: false, firstInvalidStep: 'profile' })
    expect(state.view.activeStep).toBe('profile')
    expect(state.view.steps[0]!.errorCount).toBe(1)
    expect(state.view.steps[2]!.errorCount).toBe(1)
  })

  it('stops a jump at the first step that is not filled in', () => {
    const state = connected({ steps: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }] })
    expect(state.goToStep('c')).toEqual({ changed: true, blocked: false, stepId: 'b' })
  })

  it('keeps the errors of other fields when one field is fixed', () => {
    const state = connected({ steps, validateStep: () => ({ fullName: 'Введіть ПІБ.', email: 'Введіть пошту.' }) })
    state.goNext()
    state.updateValues({ fullName: 'Іван', email: '' }, 'profile')
    // `email` appeared for the first time, but still empty: only a changed value answers its error.
    state.goNext()
    state.updateValues({ fullName: 'Іванна', email: '' }, 'profile')
    expect(messages(state, 0)).toEqual(['Введіть пошту.'])
  })

  it('shows errors of the server until an edit or new errors, and never blocks with them', () => {
    const options: FormWizardOptions = { steps, linear: false, stepErrors: { profile: ['Цей номер зайнятий.'] } }
    const state = connected(options)
    expect(state.submitAll()).toEqual({ valid: true })
    expect(messages(state, 0)).toEqual(['Цей номер зайнятий.'])

    state.updateValues({ phone: '1' }, 'profile')
    state.sync({ ...options, stepErrors: { profile: ['Цей номер зайнятий.'] } })
    expect(messages(state, 0)).toEqual([])
    state.sync({ ...options, stepErrors: { profile: ['Номер закороткий.'] } })
    expect(messages(state, 0)).toEqual(['Номер закороткий.'])
    expect(state.view.status).toContain('Профіль')
  })

  it('handles disabled steps and non-linear jumps', () => {
    const state = connected({
      steps: [{ id: 'one', title: 'One' }, { id: 'two', title: 'Two', disabled: true }, { id: 'three', title: 'Three' }],
      linear: false,
    })
    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'three' })
    expect(state.view.isLastStep).toBe(true)
  })

  it('shows every step of a read-only form without a check, and never submits it', () => {
    const state = connected({ steps, readOnly: true, validateStep: () => ['Помилка'] })
    expect(state.goNext()).toMatchObject({ changed: true, stepId: 'address' })
    expect(state.updateValues({ fullName: 'x' })).toBeUndefined()
    expect(state.submitAll()).toEqual({ valid: false })
  })
})

describe('FormWizard drafts', () => {
  const key = 'umstack:wizard-draft:enrollment'
  const options = (draftStorage: FormWizardOptions['draftStorage'], more: Partial<FormWizardOptions> = {}): FormWizardOptions =>
    ({ steps, draftKey: 'enrollment', draftStorage, ...more })

  afterEach(() => { vi.useRealTimers() })

  it('saves, offers, restores, and clears a draft on completion', () => {
    const storage = createMemoryStorage()
    const first = connected(options(storage))
    first.updateValues({ fullName: 'Тарас Шевченко', days: ['mon', 'fri'] })
    first.goNext()

    // The server renders the same markup as the first render in the browser: no draft yet.
    const second = new FormWizardState('fw', options(storage))
    expect(second.view.draftAvailable).toBe(false)
    second.connect({})
    expect(second.view.draftAvailable).toBe(true)
    expect(second.restoreDraft()?.values).toEqual({ fullName: 'Тарас Шевченко', days: ['mon', 'fri'] })
    expect(second.view.activeStep).toBe('address')
    expect(second.view.draftAvailable).toBe(false)

    expect(second.submitAll().valid).toBe(true)
    expect(storage.dump().size).toBe(0)
  })

  it('keeps an offered draft while the user types, until they decide', () => {
    const storage = createMemoryStorage()
    connected(options(storage)).updateValues({ fullName: 'Довга відповідь' })
    const second = connected(options(storage))
    second.updateValues({ fullName: 'x' })
    second.goNext()
    expect(storage.getItem(key)).toContain('Довга відповідь')
    second.saveDraftNow()
    expect(storage.getItem(key)).not.toContain('Довга відповідь')
  })

  it('never stores private fields, whatever way they are recognised', () => {
    const storage = createMemoryStorage()
    const state = connected(options(storage, { draftExclude: ['passport'] }))
    state.keepPrivate(['q7'])
    state.updateValues({
      q7: 'marked', passport: 'excluded', newPassword: 'named', card_number: '1', cvv: '123',
      payment: '4242 4242 4242 4242', ids: ['5555555555554444'], phone: '380501234567', fullName: 'Олена',
    })
    expect(JSON.parse(storage.getItem(key)!).values).toEqual({ phone: '380501234567', fullName: 'Олена' })
  })

  it('removes a draft that is too old, has no date, or is broken', () => {
    vi.useFakeTimers({ now: new Date('2026-03-01T10:00:00Z') })
    const storage = createMemoryStorage()
    connected(options(storage)).updateValues({ fullName: 'Олена' })
    vi.setSystemTime(new Date('2026-03-08T09:59:00Z'))
    expect(connected(options(storage)).view.draftAvailable).toBe(true)
    expect(connected(options(storage, { draftMaxAgeDays: 2 })).view.draftAvailable).toBe(false)
    expect(storage.dump().size).toBe(0)

    for (const entry of ['{"values":{"a":"b"}}', '{"values":{"a":"b"},"savedAt":"2999-01-01T00:00:00Z"}', 'null', '{broken']) {
      storage.setItem(key, entry)
      expect(connected(options(storage)).view.draftAvailable).toBe(false)
    }
  })

  it('works without storage, and says so only when the user asked to save', () => {
    const blocked = () => { throw new DOMException('Blocked', 'SecurityError') }
    const state = connected(options({ getItem: blocked, setItem: blocked, removeItem: blocked }))
    expect(state.updateValues({ fullName: 'Олена' })).toEqual({ fullName: 'Олена' })
    expect(state.view).toMatchObject({ draftSaved: false, status: '' })
    expect(state.saveDraftNow()).toBe(false)
    expect(state.view.status).toBe('The draft could not be saved in this browser. Keep this page open until you finish.')
    expect(state.discardDraft()).toBe(true)
    expect(state.submitAll().valid).toBe(true)
  })

  it('removes a draft on request, for example at sign-out', () => {
    const storage = createMemoryStorage()
    connected(options(storage)).updateValues({ fullName: 'Олена' })
    clearFormWizardDraft('enrollment', storage)
    expect(storage.dump().size).toBe(0)
  })
})

describe('connectFormWizard', () => {
  let root: HTMLElement
  let stop: (() => void) | undefined
  const field = <T extends HTMLElement = HTMLInputElement>(selector: string) => root.querySelector<T>(selector)!

  const mount = (html: string, options: Partial<FormWizardOptions> = {}, binding: Partial<FormWizardBinding> = {}) => {
    document.body.innerHTML = `<div class="form-wizard"><div class="form-wizard-errors" tabindex="-1"></div>
      <form novalidate>${html}<button class="form-wizard-submit" type="submit" formnovalidate data-wizard-action="submit"></button></form></div>`
    root = document.querySelector<HTMLElement>('.form-wizard')!
    const all: FormWizardOptions = { steps: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], ...options }
    const state = new FormWizardState('fw', all)
    stop = connectFormWizard(root, state, { ...binding, render: () => syncFormWizard(root, state.view, state) })
    return state
  }
  const type = (selector: string, value: string) => {
    const input = field(selector)
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const submit = () => field<HTMLButtonElement>('.form-wizard-submit').click()

  beforeEach(() => { localStorage.clear() })
  afterEach(() => {
    stop?.()
    stop = undefined
    document.body.replaceChildren()
  })

  it('reads and writes checkbox groups, radio buttons, multiple selects, and hidden inputs', () => {
    const state = mount(`
      <section data-wizard-step="a">
        <input type="checkbox" name="days" value="mon"><input type="checkbox" name="days" value="tue">
        <input type="checkbox" name="agree">
        <input type="radio" name="form" value="day"><input type="radio" name="form" value="remote">
        <select name="langs" multiple><option>uk</option><option>en</option></select>
        <input type="hidden" name="date" value="2026-09-01">
        <input type="file" name="photo">
      </section>`, { defaultValues: { days: ['tue'], form: 'remote', langs: ['uk', 'en'] } })
    expect(field('[value="mon"]').checked).toBe(false)
    expect(field('[value="tue"]').checked).toBe(true)
    expect(field('[value="remote"]').checked).toBe(true)
    expect(field<HTMLSelectElement>('select').selectedOptions).toHaveLength(2)

    field('[value="mon"]').click()
    field('[name="agree"]').click()
    expect(state.values).toEqual({ days: ['mon', 'tue'], agree: 'on', form: 'remote', langs: ['uk', 'en'], date: '2026-09-01' })
  })

  it('does not write over a field that the application changed', () => {
    const state = mount('<section data-wizard-step="a"><input name="city"><input name="region"></section>', { defaultValues: { region: 'Львівська' } })
    field('[name="region"]').value = 'Київська'
    type('[name="city"]', 'Київ')
    expect(field('[name="region"]').value).toBe('Київська')
    expect(state.values).toEqual({ city: 'Київ', region: 'Київська' })
  })

  it('goes forward on submit, focuses the heading, and joins a named error with its field', () => {
    const onComplete = vi.fn()
    mount(`
      <section data-wizard-step="a"><h3>Перший</h3><input name="email" aria-describedby="hint"></section>
      <section data-wizard-step="b"><h3>Другий</h3><input name="city"></section>`, {
      validateStep: (id, values) => id === 'a' && !values.email ? { email: 'Введіть пошту.' } : undefined,
    }, { onComplete })
    submit()
    const email = field('[name="email"]')
    expect(document.activeElement).toBe(email)
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(email.getAttribute('aria-describedby')).toBe('hint fw-panel-a-error-0')

    type('[name="email"]', 'olena@example.com')
    expect(email.hasAttribute('aria-invalid')).toBe(false)
    expect(email.getAttribute('aria-describedby')).toBe('hint')
    submit()
    expect(document.activeElement).toBe(field('[data-wizard-step="b"] h3'))
    expect(onComplete).not.toHaveBeenCalled()
    submit()
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ email: 'olena@example.com', city: '' })
  })

  it('reports a group of radio buttons once', () => {
    const state = mount(`<section data-wizard-step="a"><fieldset><legend>Форма навчання</legend>
      <input type="radio" name="form" value="day" required><input type="radio" name="form" value="remote" required></fieldset></section>`)
    submit()
    expect(messages(state, 0)).toHaveLength(1)
    expect(messages(state, 0)[0]).toMatch(/^Форма навчання: /)
  })

  it('does not make fields show errors on the way back', () => {
    mount('<section data-wizard-step="a"></section><section data-wizard-step="b"><input name="city" required></section><button type="button" data-wizard-action="previous">',
      { defaultActiveStep: 'b' })
    const onInvalid = vi.fn()
    field('[name="city"]').addEventListener('invalid', onInvalid)
    field<HTMLButtonElement>('[data-wizard-action]').click()
    expect(field('[data-wizard-step="a"]').hidden).toBe(false)
    expect(onInvalid).not.toHaveBeenCalled()
  })

  it('lets the browser submit all steps only when the form has an address and is valid', () => {
    const onSubmit = vi.fn((event: Event) => {
      const allowed = !event.defaultPrevented
      event.preventDefault()
      return allowed
    })
    const html = '<section data-wizard-step="a"><input name="fullName" required></section><section data-wizard-step="b"><input name="city"></section>'
    mount(html, { action: '/apply', defaultActiveStep: 'b' })
    document.addEventListener('submit', onSubmit)
    submit()
    expect(onSubmit).toHaveLastReturnedWith(false)
    type('[name="fullName"]', 'Олена')
    submit()
    submit()
    expect(onSubmit).toHaveLastReturnedWith(true)
    expect([...new FormData(field<HTMLFormElement>('form')).keys()]).toEqual(['fullName', 'city'])

    stop!()
    mount(html, { defaultActiveStep: 'b', defaultValues: { fullName: 'Олена' } })
    submit()
    expect(onSubmit).toHaveLastReturnedWith(false)
    document.removeEventListener('submit', onSubmit)
  })

  it('ignores the second click of a double click on Next', () => {
    const onComplete = vi.fn()
    mount('<section data-wizard-step="a"></section><section data-wizard-step="b"></section>', {}, { onComplete })
    submit()
    field('.form-wizard-submit').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 }))
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('leaves passwords, codes, and marked fields out of a draft, also after "show password"', () => {
    mount(`<section data-wizard-step="a">
      <input name="first" type="password"><input name="second" autocomplete="billing cc-number">
      <input name="third" autocomplete="one-time-code"><span data-wizard-no-draft><input name="fourth"></span>
      <input name="city"></section>`, { draftKey: 'k' })
    field('[name="first"]').type = 'text'
    for (const name of ['first', 'second', 'third', 'fourth', 'city']) type(`[name="${name}"]`, `value-${name}`)
    expect(Object.keys(JSON.parse(localStorage.getItem('umstack:wizard-draft:k')!).values)).toEqual(['city'])
  })

  it('restores a draft next to a file field, and tells the listeners of the restored fields', () => {
    const html = '<section data-wizard-step="a"><input name="city"><input type="file" name="photo"></section><button type="button" data-wizard-action="restore-draft">'
    mount(html, { draftKey: 'k' })
    type('[name="city"]', 'Львів')
    stop!()
    mount(html, { draftKey: 'k' })
    const onInput = vi.fn()
    field('[name="city"]').addEventListener('input', onInput)
    field<HTMLButtonElement>('[data-wizard-action]').click()
    expect(field('[name="city"]').value).toBe('Львів')
    expect(onInput).toHaveBeenCalledOnce()
  })
})
