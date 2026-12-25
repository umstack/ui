import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { UmAddressField } from '../elements/um-address-field.js'
import { UmCascadingSelect } from '../elements/um-cascading-select.js'
import { UmChoiceCards } from '../elements/um-choice-cards.js'
import { UmPasswordField } from '../elements/um-password-field.js'
import { UmRating } from '../elements/um-rating.js'
import { UmRepeatableRows } from '../elements/um-repeatable-rows.js'
import { UmSlugField } from '../elements/um-slug-field.js'
import { UmSurveyGrid } from '../elements/um-survey-grid.js'
import { UmTagInput } from '../elements/um-tag-input.js'
import { UmUkrainianNameField } from '../elements/um-ukrainian-name-field.js'
import { UmUnitField } from '../elements/um-unit-field.js'

const elements = {
  'um-address-field': UmAddressField,
  'um-cascading-select': UmCascadingSelect,
  'um-choice-cards': UmChoiceCards,
  'um-password-field': UmPasswordField,
  'um-rating': UmRating,
  'um-repeatable-rows': UmRepeatableRows,
  'um-slug-field': UmSlugField,
  'um-survey-grid': UmSurveyGrid,
  'um-tag-input': UmTagInput,
  'um-ukrainian-name-field': UmUkrainianNameField,
  'um-unit-field': UmUnitField,
}
type Elements = { [Tag in keyof typeof elements]: InstanceType<(typeof elements)[Tag]> }

beforeAll(() => {
  for (const [tag, element] of Object.entries(elements)) {
    if (!customElements.get(tag)) customElements.define(tag, element)
  }
})
afterEach(() => document.body.replaceChildren())

function connect<Tag extends keyof Elements>(tag: Tag, prepare: (element: Elements[Tag]) => void): Elements[Tag] {
  const element = document.createElement(tag) as Elements[Tag]
  prepare(element)
  const form = document.createElement('form')
  form.append(element)
  document.body.append(form)
  return element
}

describe('form fields as web elements', () => {
  it('keep a value that is set before the element enters the page', () => {
    const cards = connect('um-choice-cards', element => {
      element.options = [{ value: 'day', title: 'Day' }, { value: 'evening', title: 'Evening' }]
      element.value = ['evening']
    })
    const survey = connect('um-survey-grid', element => {
      element.questions = [{ id: 'q1', label: 'Clear?' }]
      element.scale = [{ value: '1', label: 'No' }, { value: '2', label: 'Yes' }]
      element.value = { q1: '2' }
    })
    const name = connect('um-ukrainian-name-field', element => { element.value = { surname: 'Коваль' } })
    const address = connect('um-address-field', element => { element.value = { city: 'Київ' } })
    const levels = connect('um-cascading-select', element => {
      element.levels = [{ id: 'faculty', label: 'Faculty', options: [{ value: 'law', label: 'Law' }] }]
      element.value = ['law']
    })
    const rows = connect('um-repeatable-rows', element => {
      element.fields = [{ name: 'title', label: 'Title' }]
      element.value = [{ title: 'One' }, { title: 'Two' }]
    })
    const password = connect('um-password-field', element => { element.value = 'таємниця' })

    expect(cards.querySelector<HTMLInputElement>('input:checked')?.value).toBe('evening')
    expect(survey.querySelector<HTMLInputElement>('input:checked')?.value).toBe('2')
    expect(name.querySelector('input')!.value).toBe('Коваль')
    expect(address.querySelector<HTMLInputElement>('[data-address-part="city"]')!.value).toBe('Київ')
    expect(levels.querySelector('select')!.value).toBe('law')
    expect([...rows.querySelectorAll<HTMLInputElement>('.repeatable-field-control')].map(input => input.value)).toEqual(['One', 'Two'])
    expect(password.querySelector('input')!.value).toBe('таємниця')
  })

  it('start with `value` and reset to `default-value` when both are given', async () => {
    const fields = [
      connect('um-unit-field', element => { element.setAttribute('value', '5'); element.setAttribute('default-value', '1') }),
      connect('um-slug-field', element => { element.setAttribute('value', 'five'); element.setAttribute('default-value', 'one') }),
      connect('um-rating', element => { element.setAttribute('value', '5'); element.setAttribute('default-value', '1') }),
      connect('um-tag-input', element => { element.setAttribute('value', 'five'); element.setAttribute('default-value', 'one') }),
      connect('um-choice-cards', element => {
        element.options = [{ value: 'one', title: 'One' }, { value: 'five', title: 'Five' }]
        element.setAttribute('value', '["five"]')
        element.setAttribute('default-value', '["one"]')
      }),
    ]
    expect(fields.map(field => String(field.value))).toEqual(['5', 'five', '5', 'five', 'five'])
    for (const field of fields) field.closest('form')!.reset()
    // The fields reset in a task of their own, after the listeners that may cancel the event.
    await new Promise<void>(resolve => { setTimeout(resolve, 0) })
    expect(fields.map(field => String(field.value))).toEqual(['1', 'one', '1', 'one', 'one'])
  })

  it('show texts and pictures that change after the first render, and keep the controls', () => {
    const cards = connect('um-choice-cards', element => { element.options = [{ value: 'day', title: 'Day', badge: 'New' }] })
    const card = cards.querySelector('input')!
    card.focus()
    cards.options = [{ value: 'day', title: 'Денна', description: 'Щодня', imageSrc: '/day.png', imageAlt: 'Сонце' }]
    expect(cards.querySelector('.choice-card-title')!.textContent).toBe('Денна')
    expect(cards.querySelector('.choice-card-description')!.textContent).toBe('Щодня')
    expect(cards.querySelector('img')!.getAttribute('src')).toBe('/day.png')
    expect(cards.querySelector<HTMLElement>('.choice-card-badge')?.hidden ?? true).toBe(true)
    expect(document.activeElement).toBe(card)

    const survey = connect('um-survey-grid', element => {
      element.questions = [{ id: 'q1', label: 'Clear?' }]
      element.scale = [{ value: '1', label: 'No' }]
    })
    const radio = survey.querySelector('input')!
    survey.questions = [{ id: 'q1', label: 'Зрозуміло?', description: 'Тема' }]
    survey.scale = [{ value: '1', label: 'Ні' }]
    expect(survey.querySelector('.survey-grid-question')!.textContent).toContain('Зрозуміло?')
    expect(survey.querySelector('.survey-grid-question-desc')!.textContent).toBe('Тема')
    expect(survey.querySelector('.survey-grid-mobile-label')!.textContent).toBe('Ні')
    expect(survey.querySelector('input')).toBe(radio)

    const rows = connect('um-repeatable-rows', element => {
      element.fields = [{ name: 'role', label: 'Role', type: 'select', options: [{ value: '', label: 'None' }] }, { name: 'note', label: 'Note' }]
      element.defaultValue = [{ note: 'x' }]
    })
    const note = rows.querySelector('input.repeatable-field-control')!
    rows.fields = [
      { name: 'role', label: 'Роль', type: 'select', options: [{ value: '', label: 'Немає' }, { value: 'lead', label: 'Керівник' }] },
      { name: 'note', label: 'Примітка', placeholder: 'Текст' },
    ]
    expect([...rows.querySelectorAll('.repeatable-field-label')].map(label => label.textContent)).toEqual(['Роль', 'Примітка'])
    expect([...rows.querySelector('select')!.options].map(option => option.text)).toEqual(['Немає', 'Керівник'])
    expect(note.getAttribute('placeholder')).toBe('Текст')
    expect(rows.querySelector('input.repeatable-field-control')).toBe(note)
    rows.fields = [{ name: 'email', label: 'E-mail', type: 'email' }]
    expect([...rows.querySelectorAll<HTMLInputElement>('.repeatable-field-control')].map(input => input.type)).toEqual(['email'])
  })

  it('never copies the password into an attribute or into an event that other scripts can hear', () => {
    const heard = vi.fn()
    document.body.addEventListener('um-value-change', heard)
    const field = connect('um-password-field', element => { element.setAttribute('name', 'password') })
    field.value = 'S3cret-owner'
    expect(document.body.outerHTML).not.toContain('S3cret-owner')
    const input = field.querySelector('input')!
    input.value = 'S3cret-typed'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    document.body.removeEventListener('um-value-change', heard)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(JSON.stringify((heard.mock.calls[0]![0] as CustomEvent).detail)).not.toContain('S3cret')
    expect(field.value).toBe('S3cret-typed')
    expect(document.body.outerHTML).not.toContain('S3cret')
  })
})
