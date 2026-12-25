/**
 * What a person can do on a page: point, type, press a key. `testing.ts` builds its helpers on these functions, so
 * no helper sets a value that a person could not set. Not exported from the package.
 */

/** A field that a person can type in. */
export type TextControl = HTMLInputElement | HTMLTextAreaElement

/** The browser shows a picker for these, so the whole value arrives at once. */
const PICKER_TYPES = new Set(['date', 'time', 'datetime-local', 'month', 'week', 'color', 'range'])
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]'

export function isTag<K extends keyof HTMLElementTagNameMap>(element: Element | null, tag: K): element is HTMLElementTagNameMap[K] {
  return element?.localName === tag
}

/** Popovers that a click has opened in an environment without popovers, such as jsdom. */
const openedWithoutSupport = new WeakSet<Element>()

function isClosedPopover(element: Element): boolean {
  if (typeof (element as HTMLElement).showPopover === 'function') return !element.matches(':popover-open')
  // jsdom never opens a popover, so read what the component says about it.
  if (openedWithoutSupport.has(element) || element.getAttribute('data-open') === 'true') return false
  return ![...element.ownerDocument.querySelectorAll('[aria-expanded="true"][aria-controls]')].some(trigger => {
    const controlled = element.ownerDocument.getElementById(trigger.getAttribute('aria-controls')!)
    return controlled !== null && element.contains(controlled)
  })
}

/** Whether nobody can see the element or reach it with a screen reader. */
export function isHidden(element: Element): boolean {
  const view = element.ownerDocument.defaultView!
  if (view.getComputedStyle(element).visibility === 'hidden') return true
  for (let node: Element | null = element; node; node = node.parentElement) {
    if ((node as HTMLElement).hidden || node.getAttribute('aria-hidden') === 'true') return true
    if (node.hasAttribute('popover')) {
      if (isClosedPopover(node)) return true
      // jsdom gives an open popover `display: none` too.
    } else if (view.getComputedStyle(node).display === 'none') return true
    const parent: Element | null = node.parentElement
    if (isTag(parent, 'details') && !parent.open && node !== parent.querySelector(':scope > summary')) return true
  }
  return false
}

export function isDisabled(element: Element): boolean {
  return element.matches(':disabled') || element.closest('[aria-disabled="true"], [data-disabled="true"]') !== null
}

/** The modal dialog on top of the page, if there is one. Nothing outside it can be used. */
function topModal(doc: Document): Element | undefined {
  return [...doc.querySelectorAll('dialog[open]')].filter(dialog =>
    dialog.getAttribute('aria-modal') === 'true' || dialog.matches(':modal')).at(-1)
}

/** Why a person cannot use the element now, as the end of a sentence. */
export function blockedBecause(element: Element): string | undefined {
  if (!element.isConnected) return 'is no longer on the page'
  if (isHidden(element)) return 'is hidden'
  if (isDisabled(element)) return 'is disabled'
  if (element.closest('[inert]')) return 'is inert'
  const modal = topModal(element.ownerDocument)
  if (modal && !modal.contains(element)) return 'is behind an open modal dialog'
  return undefined
}

function assertUsable(element: Element, what: string) {
  const reason = blockedBecause(element)
  if (reason) throw new Error(`${what} ${reason}.`)
}

/** Let promises and framework updates finish, without timers. */
export async function settle(flush?: () => void | Promise<void>): Promise<void> {
  for (let turn = 0; turn < 3; turn++) await Promise.resolve()
  if (flush) {
    await flush()
    for (let turn = 0; turn < 3; turn++) await Promise.resolve()
  }
}

function eventView(element: Element) {
  return element.ownerDocument.defaultView as Window & typeof globalThis
}

/** Moves the focus like a press on the element: to it, to the nearest focusable parent, or away from everything. */
function focusFrom(element: Element) {
  const doc = element.ownerDocument
  const target = [...ancestors(element)].find(node => node.matches(FOCUSABLE) && !isDisabled(node)) as HTMLElement | undefined
  if (target) target.focus()
  else if (doc.activeElement !== doc.body) (doc.activeElement as HTMLElement | null)?.blur()
}

function* ancestors(element: Element) {
  for (let node: Element | null = element; node; node = node.parentElement) yield node
}

/** Press and release the main mouse button on the element. Throws when a person could not. */
export function click(element: Element, what: string): void {
  assertUsable(element, what)
  const view = eventView(element)
  const shared = { bubbles: true, cancelable: true, composed: true, detail: 1, button: 0 }
  const pointer = { ...shared, pointerId: 1, pointerType: 'mouse', isPrimary: true, detail: 0 }
  element.dispatchEvent(new view.PointerEvent('pointerdown', { ...pointer, buttons: 1 }))
  if (element.dispatchEvent(new view.MouseEvent('mousedown', { ...shared, buttons: 1 }))) focusFrom(element)
  element.dispatchEvent(new view.PointerEvent('pointerup', pointer))
  element.dispatchEvent(new view.MouseEvent('mouseup', shared))
  // The press itself can remove or disable the element. The browser then sends no click.
  if (!element.isConnected || element.matches(':disabled')) return
  const accepted = element.dispatchEvent(new view.MouseEvent('click', shared))
  if (accepted) togglePopoverWithoutSupport(element)
}

/** `popovertarget` does nothing in jsdom, so remember what the click would have opened. */
function togglePopoverWithoutSupport(element: Element) {
  const id = element.closest('[popovertarget]')?.getAttribute('popovertarget')
  const popover = id ? element.ownerDocument.getElementById(id) : null
  if (!popover || typeof popover.showPopover === 'function') return
  if (!openedWithoutSupport.delete(popover)) openedWithoutSupport.add(popover)
}

/** Choosing something in a popover closes it. */
export function forgetPopover(inside: Element): void {
  for (const node of ancestors(inside)) openedWithoutSupport.delete(node)
}

function keyCode(key: string): string {
  if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`
  if (/^\d$/.test(key)) return `Digit${key}`
  if (key === ' ') return 'Space'
  return key.length > 1 ? key : ''
}

/** Press and release one key. Returns whether the page left the key to the browser. */
export function pressKey(element: Element, key: string, perform?: () => void): boolean {
  const view = eventView(element)
  const init = { key, code: keyCode(key), bubbles: true, cancelable: true, composed: true }
  const accepted = element.dispatchEvent(new view.KeyboardEvent('keydown', init))
  if (accepted) perform?.()
  // The key can have moved the focus; the release goes to the element that has it now.
  const target = element.ownerDocument.activeElement ?? element
  target.dispatchEvent(new view.KeyboardEvent('keyup', init))
  return accepted
}

/** Set `value` the way the browser does, so that React and others see it as a change by the user. */
function setNativeValue(field: TextControl | HTMLSelectElement, value: string) {
  const prototype = Object.getPrototypeOf(field) as object
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  if (setter) setter.call(field, value)
  else field.value = value
}

function inputEvent(field: TextControl, type: 'beforeinput' | 'input', data: string | null, inputType: string) {
  const view = eventView(field)
  return new view.InputEvent(type, { bubbles: true, cancelable: type === 'beforeinput', composed: true, data, inputType })
}

/** Fields that were typed in, with the value they had before. */
const uncommitted = new WeakMap<TextControl, string>()

/** A browser sends `change` when a person leaves a field that they changed, but not after a scripted `input`. */
function commitOnBlur(field: TextControl) {
  if (uncommitted.has(field)) return
  uncommitted.set(field, field.value)
  const view = eventView(field)
  // `change` comes before `blur`, so be the first to hear about it.
  const onBlur = (event: Event) => {
    if (event.target !== field) return
    view.removeEventListener('blur', onBlur, true)
    const before = uncommitted.get(field)
    uncommitted.delete(field)
    if (before !== field.value) field.dispatchEvent(new view.Event('change', { bubbles: true }))
  }
  view.addEventListener('blur', onBlur, true)
}

function selection(field: TextControl): [number, number] | null {
  try {
    return field.selectionStart === null || field.selectionEnd === null ? null : [field.selectionStart, field.selectionEnd]
  } catch {
    return null
  }
}

/** Select what the field holds and type `text` over it, one key at a time. An empty `text` clears the field. */
export async function typeOver(
  field: TextControl,
  text: string,
  what: string,
  flush?: () => void | Promise<void>,
): Promise<void> {
  if (field.readOnly) throw new Error(`${what} is read-only.`)
  if (isTag(field, 'input') && /[\r\n]/.test(text)) throw new Error(`${what} has one line, so the text cannot have a line break.`)
  const characters = Array.from(text.replace(/\r\n?/g, '\n'))
  const { maxLength } = field
  if (maxLength >= 0 && text.length > maxLength) throw new Error(`${what} takes at most ${maxLength} characters, but the text has ${text.length}.`)

  click(field, what)
  await settle(flush)
  commitOnBlur(field)

  if (PICKER_TYPES.has(field.type)) {
    setNativeValue(field, text)
    if (field.value !== text) throw new Error(`${what} (type="${field.type}") does not accept ${JSON.stringify(text)}.`)
    field.dispatchEvent(inputEvent(field, 'input', null, 'insertReplacementText'))
    await settle(flush)
    return
  }

  field.select()
  if (!characters.length) {
    if (field.value) {
      pressKey(field, 'Backspace', () => insert(field, '', 'deleteContentBackward'))
      await settle(flush)
    }
    return
  }
  // A number field hides its selection and drops half-typed numbers such as "1.", so keep the text here.
  let typed = selection(field) ? undefined : ''
  for (const character of characters) {
    assertUsable(field, what)
    if (field.ownerDocument.activeElement !== field) throw new Error(`${what} lost the focus while the text was typed.`)
    const key = character === '\n' ? 'Enter' : character
    pressKey(field, key, () => {
      if (typed !== undefined) typed += character
      insert(field, character, character === '\n' ? 'insertLineBreak' : 'insertText', typed)
    })
    await settle(flush)
  }
}

function insert(field: TextControl, text: string, inputType: string, whole?: string) {
  if (!field.dispatchEvent(inputEvent(field, 'beforeinput', text || null, inputType))) return
  const range = selection(field)
  if (range) {
    const [start, end] = range
    setNativeValue(field, field.value.slice(0, start) + text + field.value.slice(end))
    field.setSelectionRange(start + text.length, start + text.length)
  } else {
    setNativeValue(field, whole ?? '')
  }
  field.dispatchEvent(inputEvent(field, 'input', text || null, inputType))
}

/** Move the focus out of the field, as the Tab key or a click elsewhere does. */
export function leave(field: HTMLElement): void {
  field.blur()
}

/** Choose an option in the native list of a `<select>`. */
export function pickNativeOption(select: HTMLSelectElement, option: HTMLOptionElement, what: string): void {
  assertUsable(select, what)
  select.focus()
  if (select.multiple) option.selected = !option.selected
  else if (option.selected) return
  else setNativeValue(select, option.value)
  // Two options can share a value.
  if (!select.multiple && !option.selected) option.selected = true
  const view = eventView(select)
  select.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }))
  select.dispatchEvent(new view.Event('change', { bubbles: true }))
}

/** Press Escape in a dialog and do what the browser does with it when the page allows that. */
export function pressEscape(dialog: HTMLElement): void {
  const { activeElement } = dialog.ownerDocument
  const target = activeElement && dialog.contains(activeElement) ? activeElement : dialog
  pressKey(target, 'Escape', () => {
    const view = eventView(dialog)
    if (isTag(dialog, 'dialog')) {
      if (dialog.open && dialog.dispatchEvent(new view.Event('cancel', { cancelable: true })) && dialog.open) dialog.close?.()
    } else if (dialog.popover === 'auto') {
      dialog.hidePopover?.()
    }
  })
}
