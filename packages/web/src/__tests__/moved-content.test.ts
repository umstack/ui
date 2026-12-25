import { afterEach, expect, it } from 'vitest'
import '../register.js'

afterEach(() => document.body.replaceChildren())

// A table, a list that sorts its rows and a drag and drop board all move elements that are already shown.
it.each([
  'um-alert', 'um-card-body', 'um-card-footer', 'um-card-header', 'um-chip', 'um-link', 'um-toggle-button',
])('%s keeps its content when it moves to another place', tag => {
  const element = document.createElement(tag)
  element.innerHTML = '<b>Open</b>'
  document.body.append(element)
  const content = element.querySelector('b')
  const shown = element.innerHTML

  const other = document.body.appendChild(document.createElement('div'))
  other.append(element)

  expect(element.innerHTML).toBe(shown)
  expect(element.querySelector('b')).toBe(content)
})

it('shows a chip in a table that is built before it is added to the page', () => {
  const chip = document.createElement('um-chip')
  chip.append('Open')
  const table = ['um-table-cell', 'um-table-row', 'um-table-body', 'um-table'].reduce<HTMLElement>((child, tag) => {
    const parent = document.createElement(tag)
    parent.append(child)
    return parent
  }, chip)
  document.body.append(table)
  expect(document.querySelector('.chip-content')?.textContent).toBe('Open')
})

it('uses attributes and content that changed while the element was out of the page', () => {
  const chip = document.createElement('um-chip')
  chip.textContent = 'Open'
  document.body.append(chip)
  chip.remove()
  chip.setAttribute('color', 'warning')
  document.body.append(chip)
  expect(chip.querySelector<HTMLElement>('.chip')?.dataset.color).toBe('warning')

  chip.remove()
  chip.textContent = 'Full'
  document.body.append(chip)
  expect(chip.querySelector('.chip-content')?.textContent).toBe('Full')
})
