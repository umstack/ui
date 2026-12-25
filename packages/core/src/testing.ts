/**
 * Test helpers for applications that use any umstack adapter (`@umstack/web`, `@umstack/react`, `@umstack/vue`,
 * `@umstack/svelte`, `@umstack/solid`, `@umstack/angular`, `@umstack/remix`).
 *
 * They find controls by the text that a person reads, in any language, and use them like a person: with the pointer,
 * the keyboard and the focus. A control that is hidden, disabled, read-only or behind a modal dialog, or a text that
 * fits several controls, fails with a message that says so. They need only a DOM, so they run in jsdom and in a browser.
 */
import {
  blockedBecause,
  click,
  forgetPopover,
  isHidden,
  isTag,
  leave,
  pickNativeOption,
  pressEscape,
  settle,
  typeOver,
  type TextControl,
} from './testing-user.js'

/**
 * A text must be equal to what a person reads, or be the only one that contains it. Case, spaces and the kind of
 * apostrophe do not matter.
 */
export type TextMatcher = string | RegExp

export type DateInputLike = string | Date | { year: number; month: number; day: number }

export interface HelperOptions {
  /** Called after every step, for frameworks that wait for a signal to update (for example `() => fixture.whenStable()` in Angular). */
  flush?: () => void | Promise<void>
}

export interface LabelOptions extends HelperOptions {
  /** The label of the control, or its placeholder or `name`. Needed when the container has more than one. */
  label?: TextMatcher
}

export interface ChooseSelectOptions extends LabelOptions {
  /** Match options by their `value` too. Default `true`. */
  matchValue?: boolean
}

export interface PickDateOptions extends LabelOptions {
  /** How many times to press the "next month" or "previous month" button before giving up. Default `120`. */
  maxMonthSteps?: number
}

export interface AutocompleteOptions extends LabelOptions {
  /** Text to type before choosing the option. Default: the option, when it is a string. */
  query?: string
}

export interface MenuOptions extends HelperOptions {
  /** The text of the button that opens the menu. Needed when the container has more than one. */
  trigger?: TextMatcher
}

export interface ToggleOptions extends HelperOptions {
  /** The state to end in. Without it, the control is pressed once. */
  checked?: boolean
}

export interface DialogOptions extends HelperOptions {
  /** `'button'` presses the close button, `'escape'` the Escape key. Default `'auto'`: the button when there is one. */
  method?: 'auto' | 'button' | 'escape'
  /** The text of the button that closes the dialog, when it is not the cross in the corner. */
  button?: TextMatcher
}

export interface FieldOptions extends LabelOptions {
  /** Leave the field afterwards, which sends `change` and `blur`. Default `false`. */
  blur?: boolean
}

export interface MoneyFieldOptions extends LabelOptions {
  /** The currency code to choose first, for example `'UAH'`. */
  currency?: string
  /** Leave the field afterwards, so that it formats the amount. Default `true`. */
  blur?: boolean
}

export interface SubmitOptions extends HelperOptions {
  /** The text of the submit button. Default: the first one of the form, like the Enter key. */
  button?: TextMatcher
}

/* ── Reading text and finding controls ────────── */

function normalizeText(text: string | null | undefined): string {
  return (text ?? '').normalize('NFC').replace(/[’ʼ‘`]/g, "'").replace(/\s+/g, ' ').trim()
}

function matches(candidate: string, matcher: TextMatcher, partly = false): boolean {
  if (typeof matcher !== 'string') {
    matcher.lastIndex = 0
    return matcher.test(candidate)
  }
  const text = candidate.toLowerCase()
  const wanted = normalizeText(matcher).toLowerCase()
  return partly ? wanted !== '' && text.includes(wanted) : text === wanted
}

function describe(matcher: TextMatcher): string {
  return typeof matcher === 'string' ? JSON.stringify(matcher) : String(matcher)
}

function all<T extends Element>(root: ParentNode, selector: string): T[] {
  const own = root.nodeType === 1 && (root as Element).matches(selector) ? [root as Element as T] : []
  return [...own, ...root.querySelectorAll<T>(selector)]
}

function documentOf(root: ParentNode): Document {
  return root.nodeType === 9 ? root as Document : root.ownerDocument!
}

/** The text of an element without icons and other parts that are hidden from screen readers. */
function readText(element: Element): string {
  const copy = element.cloneNode(true) as Element
  for (const node of copy.querySelectorAll('[aria-hidden="true"], [hidden], input, select, textarea, svg')) node.remove()
  return normalizeText(copy.textContent)
}

/** The name that a screen reader gives the element, close enough for tests. */
function nameOf(element: Element): string {
  const doc = element.ownerDocument
  const labelledBy = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/)
    .map(id => (id && doc.getElementById(id))).filter(node => !!node)
    .map(node => readText(node as Element)).filter(Boolean).join(' ')
  if (labelledBy) return labelledBy
  const own = normalizeText(element.getAttribute('aria-label'))
  if (own) return own
  const labels = [...(element as HTMLInputElement).labels ?? []].map(readText).filter(Boolean).join(' ')
  if (labels) return labels
  const legend = isTag(element, 'fieldset') ? element.querySelector(':scope > legend') : null
  if (legend) return readText(legend)
  return readText(element) || normalizeText(element.getAttribute('title'))
}

function fieldTexts(field: Element): string[] {
  return [nameOf(field), normalizeText(field.getAttribute('placeholder')), normalizeText(field.getAttribute('name'))]
}

interface Search<T extends Element> {
  /** What to call one of them in a message, for example `Tab`. */
  kind: string
  among: T[]
  matcher: TextMatcher | undefined
  texts?: (element: T) => string[]
}

/** The one element that fits. Fails when nothing fits, when several do, and when the only one is hidden. */
function find<T extends Element>({ kind, among, matcher, texts = element => [nameOf(element)] }: Search<T>): T {
  const read = new Map(among.map(element => [element, texts(element)]))
  const fit = (elements: T[]) => {
    if (matcher === undefined) return elements
    const equal = elements.filter(element => read.get(element)!.some(text => matches(text, matcher)))
    return equal.length ? equal : elements.filter(element => read.get(element)!.some(text => matches(text, matcher, true)))
  }
  const list = (elements: T[]) => elements.map(element => JSON.stringify(read.get(element)!.find(Boolean) ?? '')).join(', ')
  const visible = among.filter(element => !isHidden(element))
  const found = fit(visible)
  if (found.length === 1) return found[0]!
  const wanted = matcher === undefined ? kind : `${kind} ${describe(matcher)}`
  if (found.length > 1) {
    throw new Error(`${wanted} is not clear: ${found.length} of them fit (${list(found)}). ${matcher === undefined ? 'Say which one' : 'Use the full text'} or pass a smaller container.`)
  }
  if (fit(among).length) throw new Error(`${wanted} is hidden.`)
  throw new Error(`${wanted} not found. ${visible.length ? `Available: ${list(visible)}.` : 'There is none in the container.'}`)
}

/** Let promises and framework updates finish, without timers. */
export async function flushMicrotasks(turns = 3): Promise<void> {
  for (let turn = 0; turn < turns; turn++) await Promise.resolve()
}

/* ── Select ───────────────────────────────────── */

async function chooseNativeOption(
  select: HTMLSelectElement,
  option: TextMatcher,
  what: string,
  matchValue: boolean,
  flush: HelperOptions['flush'],
) {
  const item = find({
    kind: 'Option',
    among: [...select.options].filter(candidate => !candidate.hidden),
    matcher: option,
    texts: candidate => [normalizeText(candidate.label || candidate.text), ...matchValue ? [candidate.value] : []],
  })
  if (item.matches(':disabled')) throw new Error(`Option ${describe(option)} is disabled.`)
  const { value } = item
  pickNativeOption(select, item, what)
  await settle(flush)
  return value
}

/**
 * Choose an option in a `Select`, by its text or value. Returns the value of the option. In a `multiple` list this
 * adds the option or takes it away.
 */
export async function chooseInSelect(
  container: ParentNode,
  option: TextMatcher,
  { label, matchValue = true, flush }: ChooseSelectOptions = {},
): Promise<string> {
  const select = find({ kind: 'Select', among: all<HTMLSelectElement>(container, 'select'), matcher: label, texts: fieldTexts })
  return chooseNativeOption(select, option, `Select ${describe(label ?? nameOf(select))}`, matchValue, flush)
}

/* ── DatePicker, Calendar, and DateInput ──────── */

interface IsoDateParts {
  year: number
  month: number
  day: number
  iso: string
}

function parseIsoDateInput(input: DateInputLike): IsoDateParts {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) throw new Error('Invalid Date passed to pickDate().')
    const year = input.getFullYear()
    const month = input.getMonth() + 1
    const day = input.getDate()
    return {
      year,
      month,
      day,
      iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    }
  }
  if (typeof input === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim())
    if (!match) {
      throw new Error(`pickDate() expects an ISO date "YYYY-MM-DD", Date, or { year, month, day }; received ${JSON.stringify(input)}.`)
    }
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    return validateDateParts(year, month, day)
  }
  return validateDateParts(input.year, input.month, input.day)
}

function validateDateParts(year: number, month: number, day: number): IsoDateParts {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Invalid date parts: year=${year}, month=${month}, day=${day}.`)
  }
  const check = new Date(Date.UTC(year, month - 1, day))
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) {
    throw new Error(`Calendar date does not exist: ${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}.`)
  }
  return {
    year,
    month,
    day,
    iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  }
}

const DATE_ROOTS = '.date-picker, .date-picker-wrapper, .date-input, .calendar'
const DAY = 'button[data-date], button.date-picker-calendar-day'

function dateOf(day: Element): string {
  return day.getAttribute('data-date') ?? day.getAttribute('aria-label') ?? ''
}

function dateTexts(root: Element): string[] {
  const named = [...root.querySelectorAll('.date-picker-label, [role="group"], input[name], .date-picker-input')]
  return [...(root.matches('[aria-label], [aria-labelledby], input') ? fieldTexts(root) : []), ...named.flatMap(fieldTexts)]
    .filter(Boolean)
}

function visibleDays(calendar: ParentNode): HTMLElement[] {
  return all<HTMLElement>(calendar, DAY).filter(day => /^\d{4}-\d\d-\d\d$/.test(dateOf(day)))
}

function findDay(calendar: ParentNode, iso: string): HTMLElement | undefined {
  const days = visibleDays(calendar).filter(day => dateOf(day) === iso)
  return days.find(day => day.getAttribute('data-outside') !== 'true') ?? days[0]
}

/** The month on screen as a number of months, or `null` when no day is on screen. */
function shownMonth(calendar: ParentNode): number | null {
  const days = visibleDays(calendar)
  const day = days.find(candidate => candidate.getAttribute('data-outside') !== 'true') ?? days[0]
  if (!day) return null
  const [year, month] = dateOf(day).split('-').map(Number)
  return year! * 12 + month! - 1
}

async function pickInCalendar(calendar: () => ParentNode, target: IsoDateParts, maxMonthSteps: number, flush: HelperOptions['flush']) {
  const wanted = target.year * 12 + target.month - 1
  // The calendar can count years in its own era, so move by the difference.
  const yearField = calendar().querySelector<HTMLInputElement>('.calendar-pickers input')
  const start = shownMonth(calendar())
  const years = start === null ? 0 : target.year - Math.floor(start / 12)
  if (yearField && years && !blockedBecause(yearField)) {
    await typeOver(yearField, String(Number(yearField.value) + years), 'The year of the calendar', flush)
    leave(yearField)
    await settle(flush)
  }

  let day = findDay(calendar(), target.iso)
  for (let step = 0; !day; step++) {
    const month = shownMonth(calendar())
    if (month === null) throw new Error('The calendar shows no days.')
    const back = wanted < month
    if (step >= maxMonthSteps || wanted === month) throw new Error(`Date ${target.iso} is not in the calendar after ${step} month steps.`)
    // The first button goes back and the last one forward, in every language and writing direction.
    const buttons = calendar().querySelectorAll('.calendar-nav-button, .date-picker-calendar-nav-button')
    const button = buttons[back ? 0 : buttons.length - 1]
    if (!button) throw new Error(`The calendar has no button to go to ${target.iso}.`)
    click(button, `The calendar cannot go to ${target.iso}: the button for the ${back ? 'previous' : 'next'} month`)
    await settle(flush)
    day = findDay(calendar(), target.iso)
  }
  if (day.getAttribute('data-unavailable') === 'true') throw new Error(`Date ${target.iso} is unavailable.`)
  click(day, `Date ${target.iso}`)
  forgetPopover(day)
  await settle(flush)
}

async function typeSegments(segments: HTMLInputElement[], target: IsoDateParts, flush: HelperOptions['flush']) {
  // The year first, so that February 29 and the 31st are never out of range on the way.
  for (const [part, digits] of [['year', 4], ['month', 2], ['day', 2]] as const) {
    const segment = segments.find(candidate => candidate.getAttribute('data-segment') === part)
    if (!segment) throw new Error(`The date field has no ${part} segment.`)
    await typeOver(segment, String(target[part]).padStart(digits, '0'), `The ${part} segment`, flush)
  }
  for (const part of ['year', 'month', 'day'] as const) {
    const shown = segments.find(candidate => candidate.getAttribute('data-segment') === part)!.value
    if (Number(shown) !== target[part]) throw new Error(`The date field did not accept ${target.iso}: the ${part} is ${JSON.stringify(shown)}.`)
  }
}

/**
 * Pick a date in a `DatePicker`, `Calendar` or `DateInput`, or in an `<input type="date">`: open the calendar, go to
 * the month and press the day, or type the parts of the date. Returns the date as `YYYY-MM-DD`.
 */
export async function pickDate(
  container: ParentNode,
  date: DateInputLike,
  { label, maxMonthSteps = 120, flush }: PickDateOptions = {},
): Promise<string> {
  const target = parseIsoDateInput(date)
  const doc = documentOf(container)
  const locate = () => {
    const found = all<HTMLElement>(container, `${DATE_ROOTS}, input[type="date"]`)
    return find({
      kind: 'Date field',
      among: found.filter(element => !found.some(other => other !== element && other.contains(element))),
      matcher: label,
      texts: dateTexts,
    })
  }
  const root = locate()
  const what = `Date field ${describe(label ?? dateTexts(root)[0] ?? '')}`

  if (isTag(root, 'input')) {
    await typeOver(root, target.iso, what, flush)
    leave(root)
    await settle(flush)
    return target.iso
  }

  const segments = all<HTMLInputElement>(root, 'input.date-input-segment')
  if (segments.length) {
    await typeSegments(segments, target, flush)
    return target.iso
  }

  const opener = root.querySelector<HTMLElement>('.date-picker-selector-button')
  if (opener && opener.getAttribute('aria-expanded') !== 'true') {
    click(opener, `${what}: the button that opens the calendar`)
    await settle(flush)
  }
  // Some adapters replace the calendar when the month changes.
  await pickInCalendar(() => {
    const popup = opener?.getAttribute('aria-controls')
    return (popup && doc.getElementById(popup)) || (root.isConnected ? root : locate())
  }, target, maxMonthSteps, flush)
  return target.iso
}

/* ── Autocomplete ─────────────────────────────── */

/**
 * Type in an `Autocomplete` or `MultiAutocomplete` and press an option of its list. Returns the text of the option.
 */
export async function chooseInAutocomplete(
  container: ParentNode,
  option: TextMatcher,
  { label, query = typeof option === 'string' ? option : undefined, flush }: AutocompleteOptions = {},
): Promise<string> {
  const input = find({ kind: 'Autocomplete', among: all<HTMLInputElement>(container, 'input[role="combobox"]'), matcher: label, texts: fieldTexts })
  const what = `Autocomplete ${describe(label ?? nameOf(input))}`
  if (query === undefined) {
    if (input.readOnly) throw new Error(`${what} is read-only.`)
    click(input, what)
    await settle(flush)
  } else {
    await typeOver(input, query, what, flush)
  }

  const listbox = documentOf(container).getElementById(input.getAttribute('aria-controls') ?? '')
  if (!listbox || isHidden(listbox)) throw new Error(`${what} shows no suggestions${query ? ` for ${JSON.stringify(query)}` : ''}.`)
  const match = find({ kind: 'Suggestion', among: all<HTMLElement>(listbox, '[role="option"]'), matcher: option })
  const text = nameOf(match)
  click(match, `Suggestion ${describe(option)}`)
  await settle(flush)
  return text
}

/* ── Tabs ─────────────────────────────────────── */

/** Press a tab and return its panel, or `null` when the tab has none. */
export async function selectTab(
  container: ParentNode,
  tab: TextMatcher,
  { flush }: HelperOptions = {},
): Promise<HTMLElement | null> {
  const match = find({ kind: 'Tab', among: all<HTMLElement>(container, '[role="tab"]'), matcher: tab })
  click(match, `Tab ${describe(tab)}`)
  await settle(flush)
  if (match.isConnected && match.getAttribute('aria-selected') !== 'true') throw new Error(`Tab ${describe(tab)} was pressed but is not selected.`)
  return documentOf(container).getElementById(match.getAttribute('aria-controls') ?? '')
}

/* ── Checkboxes, Switches, and Radios ─────────── */

async function toggle(
  kind: string,
  among: HTMLElement[],
  label: TextMatcher | undefined,
  { checked, flush }: ToggleOptions,
): Promise<boolean> {
  const control = find({ kind, among, matcher: label, texts: fieldTexts })
  const what = `${kind} ${describe(label ?? nameOf(control))}`
  const state = () => isTag(control, 'input') ? control.checked : control.getAttribute('aria-checked') === 'true'
  const reason = blockedBecause(control)
  if (reason) throw new Error(`${what} ${reason}.`)
  if (checked === undefined || state() !== checked) {
    click(control, what)
    await settle(flush)
  }
  if (checked !== undefined && state() !== checked) throw new Error(`${what} was pressed but is still ${checked ? 'off' : 'on'}.`)
  return state()
}

/** Press a `Checkbox`, or make sure that it is on or off. Returns whether it is on. */
export async function toggleCheckbox(container: ParentNode, label?: TextMatcher, options: ToggleOptions = {}): Promise<boolean> {
  return toggle('Checkbox', all(container, 'input[type="checkbox"]:not([role="switch"]), [role="checkbox"]'), label, options)
}

/** Press a `Switch`, or make sure that it is on or off. Returns whether it is on. */
export async function toggleSwitch(container: ParentNode, label?: TextMatcher, options: ToggleOptions = {}): Promise<boolean> {
  return toggle('Switch', all(container, '[role="switch"]'), label, options)
}

/** Press a radio button, by its label or value. `label` is the name of its group. Returns its value. */
export async function chooseRadio(
  container: ParentNode,
  option: TextMatcher,
  { label, flush }: LabelOptions = {},
): Promise<string> {
  const scope = label === undefined
    ? container
    : find({ kind: 'Radio group', among: all<HTMLElement>(container, '[role="radiogroup"], fieldset'), matcher: label })
  const radio = find({
    kind: 'Radio button',
    among: all<HTMLInputElement>(scope, 'input[type="radio"]'),
    matcher: option,
    texts: candidate => [nameOf(candidate), candidate.value],
  })
  click(radio, `Radio button ${describe(option)}`)
  await settle(flush)
  if (!radio.checked) throw new Error(`Radio button ${describe(option)} was pressed but is not selected.`)
  return radio.value
}

/* ── Dropdown / Menu ──────────────────────────── */

const MENU_ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'

/** Open a `Dropdown`, when it is closed, and press an item. Without a button in the container, use the `Menu` in it. */
export async function chooseMenuItem(
  container: ParentNode,
  item: TextMatcher,
  { trigger: triggerText, flush }: MenuOptions = {},
): Promise<HTMLElement> {
  const triggers = all<HTMLElement>(container, '[aria-haspopup="menu"], [aria-haspopup="true"]')
  let scope: ParentNode = container
  if (triggers.length || triggerText !== undefined) {
    const trigger = find({ kind: 'Menu button', among: triggers, matcher: triggerText })
    const menu = () => documentOf(container).getElementById(trigger.getAttribute('aria-controls') ?? trigger.getAttribute('popovertarget') ?? '')
    let open = menu()
    if (!open || isHidden(open)) {
      click(trigger, `Menu button ${describe(triggerText ?? nameOf(trigger))}`)
      await settle(flush)
      open = menu()
    }
    if (!open || isHidden(open)) throw new Error(`The menu did not open for ${describe(item)}.`)
    scope = open
  }
  const match = find({ kind: 'Menu item', among: all<HTMLElement>(scope, MENU_ITEM), matcher: item })
  click(match, `Menu item ${describe(item)}`)
  forgetPopover(match)
  await settle(flush)
  return match
}

/* ── Dialog / Modal / Drawer / AlertDialog ────── */

function openDialogs(container: ParentNode): HTMLElement[] {
  return all<HTMLElement>(container, 'dialog[open], [role="dialog"]:not(dialog), [role="alertdialog"]:not(dialog)')
    .filter(dialog => !isHidden(dialog))
}

/** The open dialog, the last one when several are open, or `null`. */
export function getOpenDialog(container: ParentNode = document): HTMLElement | null {
  return openDialogs(container).at(-1) ?? null
}

/** Press a button and return the dialog that it opens. */
export async function openDialog(
  container: ParentNode,
  trigger?: TextMatcher,
  { flush }: HelperOptions = {},
): Promise<HTMLElement> {
  const button = find({
    kind: 'Button',
    among: all<HTMLElement>(container, trigger === undefined ? '[aria-haspopup="dialog"]' : 'button, a[href], [role="button"]'),
    matcher: trigger,
  })
  const doc = documentOf(container)
  const before = new Set(openDialogs(doc))
  click(button, `Button ${describe(trigger ?? nameOf(button))}`)
  await settle(flush)
  const opened = openDialogs(doc).filter(dialog => !before.has(dialog)).at(-1)
  if (!opened) throw new Error(`Button ${describe(trigger ?? nameOf(button))} was pressed but no dialog opened.`)
  return opened
}

/** Close the open dialog with its close button or the Escape key. Fails when it stays open. */
export async function closeDialog(
  container: ParentNode = document,
  { method = 'auto', button, flush }: DialogOptions = {},
): Promise<void> {
  const dialog = getOpenDialog(container)
  if (!dialog) throw new Error('No open dialog found.')
  const named = button === undefined
    ? [...dialog.querySelectorAll<HTMLElement>('.modal-close-btn, .drawer-close, [data-dialog-close]')].find(node => !isHidden(node))
    : find({ kind: 'Button', among: all<HTMLElement>(dialog, 'button, [role="button"]'), matcher: button })
  if (method === 'button' && !named) throw new Error('The dialog has no close button. Say which one closes it with `button`.')
  if (named && method !== 'escape') click(named, 'The close button')
  else pressEscape(dialog)
  await settle(flush)
  if (openDialogs(documentOf(container)).includes(dialog)) {
    throw new Error(`The dialog stayed open after ${named && method !== 'escape' ? 'its close button was pressed' : 'the Escape key'}.`)
  }
}

/* ── Text fields, MoneyField, OTP, Accordion ──── */

const NOT_TEXT = ['hidden', 'checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'image'].map(type => `:not([type="${type}"])`).join('')

/** Type a text over what an `<input>` or `<textarea>` holds. An empty text clears the field. */
export async function fillField(
  container: ParentNode,
  value: string,
  { label, blur = false, flush }: FieldOptions = {},
): Promise<TextControl> {
  const field = find({ kind: 'Field', among: all<TextControl>(container, `input${NOT_TEXT}, textarea`), matcher: label, texts: fieldTexts })
  await typeOver(field, value, `Field ${describe(label ?? nameOf(field))}`, flush)
  if (blur) {
    leave(field)
    await settle(flush)
  }
  return field
}

/** Type an amount in a `MoneyField` and, if asked, choose its currency first. Returns the text that the field shows. */
export async function fillMoneyField(
  container: ParentNode,
  amount: string,
  { label, currency, blur = true, flush }: MoneyFieldOptions = {},
): Promise<string> {
  const input = find({ kind: 'Money field', among: all<HTMLInputElement>(container, '.money-field input.money-field-input'), matcher: label, texts: fieldTexts })
  const what = `Money field ${describe(label ?? nameOf(input))}`
  if (currency !== undefined) {
    const select = input.closest('.money-field')!.querySelector('select')
    if (!select) throw new Error(`${what} has no choice of currency.`)
    await chooseNativeOption(select, currency, `The currency of ${what}`, true, flush)
  }
  await typeOver(input, amount, what, flush)
  if (blur) {
    leave(input)
    await settle(flush)
  }
  return input.value
}

/** Type a code in an `InputOTP`: press the first box and let the field move the focus on. Returns the code it shows. */
export async function fillOtp(
  container: ParentNode,
  code: string,
  { label, flush }: LabelOptions = {},
): Promise<string> {
  const group = find({ kind: 'Code field', among: all<HTMLElement>(container, '.input-otp'), matcher: label })
  const what = `Code field ${describe(label ?? nameOf(group))}`
  const boxes = () => [...group.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')]
  const characters = Array.from(code)
  if (characters.length > boxes().length) throw new Error(`${what} takes ${boxes().length} characters, but the code has ${characters.length}.`)
  let box = boxes()[0]
  for (const [index, character] of characters.entries()) {
    if (!box) throw new Error(`${what} did not move the focus to box ${index + 1}.`)
    await typeOver(box, character, what, flush)
    const active = group.ownerDocument.activeElement
    if (boxes()[index]?.value !== character) throw new Error(`${what} did not accept ${JSON.stringify(character)} in box ${index + 1}.`)
    box = boxes().find((candidate, position) => candidate === active && position === index + 1)
  }
  return boxes().map(candidate => candidate.value).join('')
}

/** Press the heading of an `Accordion` item. Returns whether the item is open now. */
export async function toggleAccordionItem(
  container: ParentNode,
  heading: TextMatcher,
  { flush }: HelperOptions = {},
): Promise<boolean> {
  const trigger = find({ kind: 'Accordion item', among: all<HTMLElement>(container, 'summary, .accordion-trigger'), matcher: heading })
  click(trigger, `Accordion item ${describe(heading)}`)
  await settle(flush)
  const details = trigger.closest('details')
  return details ? details.open : trigger.getAttribute('aria-expanded') === 'true'
}

/* ── Forms and Toasts ─────────────────────────── */

function formOf(container: ParentNode): HTMLFormElement {
  return find({ kind: 'Form', among: all<HTMLFormElement>(container, 'form'), matcher: undefined })
}

/** Press the submit button of the form. The browser checks the fields first, so `submit` can be stopped by an empty required field. */
export async function submitForm(container: ParentNode, { button, flush }: SubmitOptions = {}): Promise<void> {
  const form = formOf(container)
  const buttons = [...form.elements].filter((element): element is HTMLElement =>
    element.matches('button:not([type]), [type="submit"], [type="image"]') && !isHidden(element))
  const submitter = button === undefined
    ? buttons[0]
    : find({ kind: 'Submit button', among: buttons, matcher: button, texts: element => [nameOf(element), normalizeText((element as HTMLInputElement).value)] })
  if (submitter) click(submitter, `Submit button ${describe(button ?? nameOf(submitter))}`)
  else form.requestSubmit()
  await settle(flush)
}

/** Press the reset button of the form, or reset the form when it has none. */
export async function resetForm(container: ParentNode, { flush }: HelperOptions = {}): Promise<void> {
  const form = formOf(container)
  const button = [...form.elements].find(element => element.matches('[type="reset"]') && !isHidden(element))
  if (button) click(button, 'The reset button')
  else form.reset()
  await settle(flush)
}

const ERROR_TEXT = '[class$="-error"], [data-invalid]:not(input, select, textarea), [role="alert"]'

/** The error that a person reads next to a field, or in the container when `label` is left out. `''` when there is none. */
export function getFieldError(container: ParentNode, label?: TextMatcher): string {
  const read = (nodes: Element[]) => nodes.filter(node => !isHidden(node)).map(readText).find(Boolean) ?? ''
  if (label === undefined) return read(all(container, ERROR_TEXT))
  const control = find({
    kind: 'Field',
    among: all<HTMLElement>(container, `input:not([type="hidden"]), select, textarea, [role="group"], [role="radiogroup"]`),
    matcher: label,
    texts: fieldTexts,
  })
  const ids = (name: string) => (control.getAttribute(name) ?? '').split(/\s+/).filter(Boolean)
    .map(id => documentOf(container).getElementById(id)).filter(node => node !== null)
  const described = ids('aria-describedby')
  const marked = described.flatMap(node => all<Element>(node, ERROR_TEXT))
  return read(ids('aria-errormessage')) || read(marked) || (control.getAttribute('aria-invalid') === 'true' ? read(described) : '')
}

/** The toasts on screen. */
export function getToasts(container: ParentNode = document): HTMLElement[] {
  return all<HTMLElement>(container, '.toast').filter(toast => !isHidden(toast))
}

/** Press the close button of a toast. */
export async function dismissToast(container: ParentNode = document, text?: TextMatcher, { flush }: HelperOptions = {}): Promise<void> {
  const toast = find({ kind: 'Toast', among: all<HTMLElement>(container, '.toast'), matcher: text, texts: element => [normalizeText(element.textContent)] })
  const button = toast.querySelector('.toast-close')
  if (!button) throw new Error(`Toast ${describe(text ?? readText(toast))} has no close button.`)
  click(button, `The close button of the toast ${describe(text ?? readText(toast))}`)
  await settle(flush)
}
