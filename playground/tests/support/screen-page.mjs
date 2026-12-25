import assert from 'node:assert/strict'
import { installPage } from './page-dom.mjs'
import { buildScreens } from './build-screens.mjs'

/** What jsdom lacks and the components ask for while they start. */
class NoObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** Opens a page with the built screens. `problems` collects everything that a browser console would show. */
export async function openScreens() {
  const window = installPage('<!doctype html><html lang="en"><body></body></html>')
  window.matchMedia = globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.ResizeObserver = globalThis.ResizeObserver = NoObserver
  window.IntersectionObserver = globalThis.IntersectionObserver = NoObserver
  const problems = []
  const note = (...parts) => problems.push(parts.map(part => part?.stack ?? String(part)).join(' ').slice(0, 600))
  console.error = note
  console.warn = note
  window.addEventListener('error', event => note(event.error ?? event.message))
  window.addEventListener('unhandledrejection', event => note(event.reason))
  window.DataTransfer = globalThis.DataTransfer = class {
    files = []
    items = { add: file => this.files.push(file) }
  }
  // jsdom reports an attempt to leave the page, so a form that really submits is a problem as well.
  window.HTMLFormElement.prototype.submit = () => note('A form left the page')
  const screens = await buildScreens()
  // The page loads its language before it draws anything.
  await screens.setLocale('en')
  return { ...screens, problems }
}

const visible = element => !element.closest('[hidden], [aria-hidden="true"], template')
const clean = text => text.replace(/\s+/g, ' ').trim()

/** Accessible name, as far as these screens need it. */
export function nameOf(element) {
  const byId = ids => ids.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '').join(' ')
  const labelledBy = element.getAttribute('aria-labelledby')
  const name = (labelledBy && byId(labelledBy)) || element.getAttribute('aria-label')
    || [...(element.labels ?? [])].map(label => label.textContent).join(' ') || element.textContent
  return clean(name)
}

/** Waits for the frameworks, which draw at different times. */
export async function until(check, message) {
  const end = Date.now() + 2000
  for (;;) {
    const value = check()
    if (value) return value
    if (Date.now() > end) assert.fail(typeof message === 'function' ? message() : message)
    await new Promise(resolve => setTimeout(resolve, 4))
  }
}

const nextTask = () => new Promise(resolve => setTimeout(resolve))

/** Reads and uses a screen the way a person does: by names, roles and text. */
export class ScreenPage {
  constructor(host) { this.host = host }

  all(selector) { return [...this.host.querySelectorAll(selector)].filter(visible) }
  /** Words on the screen, without the parts that nobody sees. */
  text(selector) {
    const root = selector ? this.host.querySelector(selector) : this.host
    if (!root) return ''
    const walker = document.createTreeWalker(root, 4)
    const words = []
    while (walker.nextNode()) if (visible(walker.currentNode.parentElement) && !walker.currentNode.parentElement.closest('style, script')) words.push(walker.currentNode.data)
    return clean(words.join(' '))
  }
  message() { return this.text('.screen-message') }
  headings() { return this.all('h1, h2, h3, h4, h5, h6').map(element => ({ level: Number(element.tagName[1]), text: clean(element.textContent) })) }
  rows() { return this.all('tbody tr').map(row => [...row.querySelectorAll('td')].map(cell => clean(cell.textContent))) }

  find(selector, name) {
    const found = this.all(selector).filter(element => nameOf(element) === name)
    assert.ok(found.length > 0, `No ${selector} "${name}". There are: ${this.all(selector).map(nameOf).join(' | ')}`)
    return found[0]
  }
  button(name) { return this.find('button, a.btn', name) }
  field(name) { return this.find('input, select, textarea', name) }

  /** A click also moves the focus, as in a browser. The next step of a person never comes in the same task. */
  async click(target) {
    const element = typeof target === 'string' ? this.button(target) : target
    assert.ok(!element.disabled, `${nameOf(element)} is disabled`)
    element.focus()
    element.click()
    await nextTask()
  }
  /** `userEvent` for one field: the value changes and the events of typing follow. */
  async type(name, value) {
    const field = this.field(name)
    field.focus()
    const prototype = field.localName === 'select' ? window.HTMLSelectElement : field.localName === 'textarea' ? window.HTMLTextAreaElement : window.HTMLInputElement
    Object.getOwnPropertyDescriptor(prototype.prototype, 'value').set.call(field, value)
    field.dispatchEvent(new window.Event('input', { bubbles: true }))
    field.dispatchEvent(new window.Event('change', { bubbles: true }))
    await nextTask()
  }
  async key(key) {
    document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await nextTask()
  }

  async shows(text) {
    await until(() => this.text().includes(text), () => `"${text}" is not on the screen: ${this.text().slice(0, 700)}`)
  }
  async hides(text) {
    await until(() => !this.text().includes(text), () => `"${text}" is still on the screen`)
  }
  async says(text) {
    await until(() => this.message() === text, () => `The message is "${this.message()}", not "${text}"`)
  }
  async focuses(selector, name) {
    const active = () => document.activeElement
    await until(
      () => active()?.matches(selector) && this.host.contains(active()) && (name === undefined || nameOf(active()) === name),
      () => `The focus is on <${active()?.localName} class="${active()?.className}"> "${active() && nameOf(active())}", not on ${selector} "${name ?? ''}"`,
    )
  }
  /** The text that a field points to with `aria-describedby`. */
  description(name) {
    return clean((this.field(name).getAttribute('aria-describedby') ?? '').split(/\s+/)
      .map(id => id && document.getElementById(id)?.textContent || '').join(' '))
  }
}
