import type { EditableTextOptions } from '@umstack/core'
import { afterEach, expect, it, vi } from 'vitest'
import { editableTextContract } from '../../../core/test-support/editable-text-contract.js'
import '../register.js'
import type { UmEditableText } from '../elements/um-editable-text.js'

afterEach(() => document.body.replaceChildren())

/** Functions and objects are properties, everything else is an attribute. */
function apply(element: UmEditableText, props: EditableTextOptions) {
  for (const [name, value] of Object.entries(props)) {
    if (name === 'onSave' || name === 'labels') Object.assign(element, { [name]: value })
    else if (name.startsWith('on')) continue
    else {
      const attribute = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
      if (value === undefined || value === false) element.removeAttribute(attribute)
      else element.setAttribute(attribute, value === true ? '' : String(value))
    }
  }
}

editableTextContract('Web', async (initial, parent = document.body) => {
  const container = document.createElement('div')
  const element = document.createElement('um-editable-text')
  const { onValueChange, onEditingChange } = initial
  if (onValueChange) element.addEventListener('um-value-change', event => onValueChange((event as CustomEvent<{ value: string }>).detail.value))
  if (onEditingChange) element.addEventListener('um-editing-change', event => onEditingChange((event as CustomEvent<{ editing: boolean }>).detail.editing))
  apply(element as UmEditableText, initial)
  container.append(element)
  parent.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { apply(element as UmEditableText, next) },
  }
}, { controlled: false })

it('opens and changes from code without an event, before and after it is in the page', () => {
  const element = document.createElement('um-editable-text') as UmEditableText
  const listener = vi.fn()
  element.addEventListener('um-value-change', listener)
  element.addEventListener('um-editing-change', listener)
  element.value = 'Algebra'
  element.editing = true
  document.body.append(element)
  expect([element.value, element.editing, document.activeElement]).toEqual(['Algebra', true, element.querySelector('.editable-text-input')])
  element.editing = false
  element.value = 'Geometry'
  expect(element.querySelector('.editable-text-display')?.textContent).toBe('Geometry')
  expect(listener).not.toHaveBeenCalled()
})

it('finishes a save while the element moves to another place', async () => {
  const element = document.createElement('um-editable-text') as UmEditableText
  let finish = () => {}
  element.onSave = () => new Promise<void>(resolve => { finish = resolve })
  document.body.append(element)
  element.editing = true
  const input = element.querySelector<HTMLInputElement>('.editable-text-input')!
  input.value = 'Geometry'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  element.querySelector<HTMLElement>('.editable-text-save')!.click()
  const place = document.createElement('section')
  document.body.append(place)
  place.append(element)
  finish()
  await Promise.resolve()
  await Promise.resolve()
  expect([element.value, element.editing]).toEqual(['Geometry', false])
})
