/**
 * Framework-agnostic test helpers for applications using any umstack adapter
 * (`@umstack/web`, `@umstack/react`, `@umstack/vue`, `@umstack/svelte`,
 * `@umstack/solid`, `@umstack/angular`, `@umstack/remix`).
 *
 * Helpers interact through accessible roles, labels, and native HTML controls
 * rather than framework internals, and use native property setters so controlled
 * inputs work identically across all seven adapters.
 */

export type TextMatcher = string | RegExp

export type DateInputLike = string | Date | { year: number; month: number; day: number }

export interface HelperOptions {
  /** Optional framework settle hook (for example `() => app.tick()` in zoneless Angular tests). */
  flush?: () => void | Promise<void>
}

export interface ChooseSelectOptions extends HelperOptions {
  /** Match a specific `<select>` or combobox by its accessible label, name, or placeholder. */
  label?: TextMatcher
  /** Match options by `value` attribute as well as visible label text. Default `true`. */
  matchValue?: boolean
}

export interface PickDateOptions extends HelperOptions {
  /** Match a specific date field or calendar by its accessible label or name. */
  label?: TextMatcher
  /** Maximum number of month-navigation clicks before failing. Default `120`. */
  maxMonthSteps?: number
}

export interface AutocompleteOptions extends HelperOptions {
  /** Match a specific combobox by its accessible label, name, or placeholder. */
  label?: TextMatcher
  /** Text typed into the input before selecting the option. Defaults to the option text when `option` is a string. */
  query?: string
}

export interface MenuOptions extends HelperOptions {
  /** Accessible name of the menu trigger button to open first, if not already open. */
  trigger?: TextMatcher
}

export interface ToggleOptions extends HelperOptions {
  /** Desired checked state. When omitted, toggles the current state. */
  checked?: boolean
}

export interface DialogOptions extends HelperOptions {
  /** How to close the dialog: `'button'` clicks the close button, `'escape'` dispatches Escape. Default `'auto'`. */
  method?: 'auto' | 'button' | 'escape'
}

export interface FieldOptions extends HelperOptions {
  /** Match a specific input or textarea by its accessible label, name, or placeholder. */
  label?: TextMatcher
  /** Dispatch a blur event after filling the value. Default `false`. */
  blur?: boolean
}

export interface MoneyFieldOptions extends HelperOptions {
  /** Match a specific MoneyField by its accessible label or name. */
  label?: TextMatcher
  /** Optional ISO currency code (e.g. `'USD'`, `'UAH'`) to switch to before or after entering the amount. */
  currency?: string
  /** Dispatch blur so the field formats and normalizes the amount. Default `true`. */
  blur?: boolean
}

const nativeInputValueSetter = typeof HTMLInputElement !== 'undefined'
  ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  : undefined

const nativeTextareaValueSetter = typeof HTMLTextAreaElement !== 'undefined'
  ? Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
  : undefined

const nativeSelectValueSetter = typeof HTMLSelectElement !== 'undefined'
  ? Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set
  : undefined

function normalizeSpace(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim()
}

function matchesText(candidate: string | null | undefined, matcher: TextMatcher): boolean {
  const normalized = normalizeSpace(candidate)
  if (typeof matcher === 'string') {
    return normalized.toLowerCase() === normalizeSpace(matcher).toLowerCase()
  }
  matcher.lastIndex = 0
  return matcher.test(normalized)
}

function matchesTextLoose(candidate: string | null | undefined, matcher: TextMatcher): boolean {
  const normalized = normalizeSpace(candidate)
  if (typeof matcher === 'string') {
    const target = normalizeSpace(matcher).toLowerCase()
    return normalized.toLowerCase() === target || normalized.toLowerCase().includes(target)
  }
  matcher.lastIndex = 0
  return matcher.test(normalized)
}

function describeMatcher(matcher: TextMatcher): string {
  return typeof matcher === 'string' ? JSON.stringify(matcher) : String(matcher)
}

function rootDocument(root: ParentNode): Document {
  return root.nodeType === 9 ? (root as Document) : root.ownerDocument ?? document
}

function querySelfOrAll<T extends Element>(root: ParentNode, selector: string): T[] {
  const results: T[] = []
  if (root instanceof Element && root.matches(selector)) {
    results.push(root as unknown as T)
  }
  results.push(...Array.from(root.querySelectorAll<T>(selector)))
  return results
}

/** Read an element's accessible name from `aria-label`, `aria-labelledby`, associated `<label>`, `placeholder`, or text. */
function accessibleName(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label')
  if (ariaLabel) return normalizeSpace(ariaLabel)

  const doc = element.ownerDocument ?? document
  const labelledBy = element.getAttribute('aria-labelledby')
  if (labelledBy) {
    const parts = labelledBy
      .trim()
      .split(/\s+/)
      .map(id => normalizeSpace(doc.getElementById(id)?.textContent))
      .filter(Boolean)
    if (parts.length) return parts.join(' ')
  }

  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
    if (element.labels && element.labels.length > 0) {
      const labelText = Array.from(element.labels).map(label => normalizeSpace(label.textContent)).filter(Boolean).join(' ')
      if (labelText) return labelText
    }
    if (element.id) {
      const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(element.id) : element.id
      const linked = doc.querySelector(`label[for="${escaped}"]`)
      if (linked) return normalizeSpace(linked.textContent)
    }
    const wrappingLabel = element.closest('label')
    if (wrappingLabel) {
      const clone = wrappingLabel.cloneNode(true) as HTMLElement
      for (const nested of clone.querySelectorAll('input, select, textarea, button')) nested.remove()
      const text = normalizeSpace(clone.textContent)
      if (text) return text
    }
    if ('placeholder' in element && element.placeholder) return normalizeSpace(element.placeholder)
    if (element.name) return element.name
  }

  return normalizeSpace(element.textContent)
}

function isElementDisabled(element: Element): boolean {
  if ('disabled' in element && Boolean((element as HTMLButtonElement).disabled)) return true
  if (element.getAttribute('aria-disabled') === 'true') return true
  if (element.getAttribute('data-disabled') === 'true' || element.hasAttribute('disabled')) return true
  return false
}

function setInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  if (input instanceof HTMLTextAreaElement) {
    if (nativeTextareaValueSetter) nativeTextareaValueSetter.call(input, value)
    else input.value = value
  } else {
    if (nativeInputValueSetter) nativeInputValueSetter.call(input, value)
    else input.value = value
  }
}

function setSelectValue(select: HTMLSelectElement, value: string): void {
  if (nativeSelectValueSetter) nativeSelectValueSetter.call(select, value)
  else select.value = value
}

function dispatchInputAndChange(target: HTMLElement): void {
  target.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  target.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
}

function dispatchBlur(target: HTMLElement): void {
  target.dispatchEvent(new FocusEvent('blur', { bubbles: false }))
  target.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }))
}

function isHiddenElement(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return false
  if (element.hidden || element.getAttribute('aria-hidden') === 'true') return true
  return false
}

function findByMatcher<T extends Element>(elements: T[], matcher?: TextMatcher): T | undefined {
  if (!matcher) return elements[0]
  const exact = elements.find(element =>
    matchesText(accessibleName(element), matcher) ||
    matchesText(element.getAttribute('name'), matcher) ||
    matchesText(element.getAttribute('placeholder'), matcher),
  )
  if (exact) return exact
  return elements.find(element =>
    matchesTextLoose(accessibleName(element), matcher) ||
    matchesTextLoose(element.getAttribute('name'), matcher),
  )
}

/** Wait for pending microtasks and framework DOM updates without real timers. */
export async function flushMicrotasks(turns = 3): Promise<void> {
  for (let i = 0; i < turns; i++) {
    await Promise.resolve()
  }
}

async function settle(flush?: () => void | Promise<void>): Promise<void> {
  await flushMicrotasks()
  if (flush) await flush()
}

/* ── Select ───────────────────────────────────── */

/**
 * Choose an option in a umstack `Select` (native `<select>` or ARIA combobox/listbox).
 * Returns the selected option's value.
 */
export async function chooseInSelect(
  container: ParentNode | HTMLElement,
  option: TextMatcher,
  options: ChooseSelectOptions = {},
): Promise<string> {
  const { label, matchValue = true } = options
  const selects = querySelfOrAll<HTMLSelectElement>(container, 'select.select-native, select').filter(el => !isHiddenElement(el))
  const select = findByMatcher(selects, label)

  if (select) {
    if (isElementDisabled(select)) {
      throw new Error(`Cannot choose ${describeMatcher(option)} because the select control is disabled.`)
    }
    const candidateOptions = Array.from(select.options).filter(item => !item.hidden)
    const match = candidateOptions.find(item => matchesText(item.textContent, option))
      ?? (matchValue ? candidateOptions.find(item => matchesText(item.value, option)) : undefined)
      ?? candidateOptions.find(item => matchesTextLoose(item.textContent, option))

    if (!match) {
      const available = candidateOptions.map(item => `${JSON.stringify(normalizeSpace(item.textContent))} (value=${JSON.stringify(item.value)})`).join(', ')
      throw new Error(`Select option ${describeMatcher(option)} not found. Available options: ${available || '(none)'}`)
    }
    if (match.disabled) {
      throw new Error(`Select option ${describeMatcher(option)} is disabled.`)
    }

    select.focus()
    setSelectValue(select, match.value)
    dispatchInputAndChange(select)
    await flushMicrotasks()
    return select.value
  }

  // Fallback for ARIA listbox / custom combobox select
  const comboboxes = querySelfOrAll<HTMLElement>(container, '[role="combobox"]')
  const trigger = findByMatcher(comboboxes, label)
  if (trigger) {
    if (isElementDisabled(trigger)) {
      throw new Error(`Cannot choose ${describeMatcher(option)} because the combobox is disabled.`)
    }
    if (trigger.getAttribute('aria-expanded') !== 'true') {
      trigger.click()
      await flushMicrotasks()
    }
    const listboxId = trigger.getAttribute('aria-controls')
    const doc = rootDocument(container)
    const listbox = (listboxId ? doc.getElementById(listboxId) : null) ?? container
    const optionEls = querySelfOrAll<HTMLElement>(listbox, '[role="option"]')
    const match = optionEls.find(el => matchesText(el.textContent, option))
      ?? (matchValue ? optionEls.find(el => matchesText(el.getAttribute('data-value'), option)) : undefined)
      ?? optionEls.find(el => matchesTextLoose(el.textContent, option))

    if (!match) {
      const available = optionEls.map(el => JSON.stringify(normalizeSpace(el.textContent))).join(', ')
      throw new Error(`Option ${describeMatcher(option)} not found. Available options: ${available || '(none)'}`)
    }
    if (isElementDisabled(match)) {
      throw new Error(`Option ${describeMatcher(option)} is disabled.`)
    }
    match.click()
    await flushMicrotasks()
    return match.getAttribute('data-value') ?? normalizeSpace(match.textContent)
  }

  throw new Error(
    label
      ? `No select control matching ${describeMatcher(label)} found.`
      : 'No select control found in container.',
  )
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

function findDateScope(container: ParentNode, label?: TextMatcher): ParentNode {
  if (!label) return container
  const wrappers = querySelfOrAll<HTMLElement>(
    container,
    '.date-picker-wrapper, .date-input, .calendar, um-date-picker, um-date-input, um-calendar',
  )
  for (const wrapper of wrappers) {
    if (matchesTextLoose(accessibleName(wrapper), label)) return wrapper
    const innerLabel = wrapper.querySelector('label, [aria-label]')
    if (innerLabel && (matchesTextLoose(innerLabel.textContent, label) || matchesTextLoose(innerLabel.getAttribute('aria-label'), label))) {
      return wrapper
    }
    const named = wrapper.querySelector<HTMLInputElement>('input[name]')
    if (named && matchesText(named.name, label)) return wrapper
  }
  const nativeDates = querySelfOrAll<HTMLInputElement>(container, 'input[type="date"]')
  const nativeMatch = findByMatcher(nativeDates, label)
  if (nativeMatch) return nativeMatch
  throw new Error(`No date component matching ${describeMatcher(label)} found.`)
}

function readDayIso(button: HTMLButtonElement): string | null {
  const dataDate = button.getAttribute('data-date')
  if (dataDate && /^\d{4}-\d{2}-\d{2}$/.test(dataDate)) return dataDate
  const aria = button.getAttribute('aria-label')
  if (aria && /^\d{4}-\d{2}-\d{2}$/.test(aria)) return aria
  return null
}

function findVisibleDayButton(scope: ParentNode, iso: string): HTMLButtonElement | undefined {
  const buttons = querySelfOrAll<HTMLButtonElement>(scope, 'button.calendar-day, button.date-picker-calendar-day, button[data-date]')
  const exact = buttons.find(btn => readDayIso(btn) === iso && btn.getAttribute('data-outside') !== 'true')
  if (exact) return exact
  return buttons.find(btn => readDayIso(btn) === iso)
}

function currentDisplayedMonthKey(scope: ParentNode): number | null {
  const buttons = querySelfOrAll<HTMLButtonElement>(scope, 'button.calendar-day, button.date-picker-calendar-day, button[data-date]')
  const insideMonth = buttons.find(btn => btn.getAttribute('data-outside') !== 'true' && readDayIso(btn) !== null)
    ?? buttons.find(btn => readDayIso(btn) !== null)
  if (!insideMonth) return null
  const iso = readDayIso(insideMonth)!
  const [y, m] = iso.split('-').map(Number)
  return y! * 12 + (m! - 1)
}

/**
 * Pick a date in a umstack `DatePicker`, `Calendar`, `DateInput`, or native `<input type="date">`.
 * Opens the calendar popup if closed, navigates months if needed, and clicks the target day.
 * Returns the ISO date string (`YYYY-MM-DD`).
 */
export async function pickDate(
  container: ParentNode | HTMLElement,
  date: DateInputLike,
  options: PickDateOptions = {},
): Promise<string> {
  const target = parseIsoDateInput(date)
  const { label, maxMonthSteps = 120, flush } = options
  const scope = findDateScope(container, label)

  // Native <input type="date">
  if (scope instanceof HTMLInputElement && scope.type === 'date') {
    if (isElementDisabled(scope)) throw new Error(`Cannot pick date ${target.iso} because the input is disabled.`)
    setInputValue(scope, target.iso)
    dispatchInputAndChange(scope)
    await settle(flush)
    return scope.value
  }

  // Open DatePicker popover when closed
  const selectorButton = querySelfOrAll<HTMLButtonElement>(scope, 'button.date-picker-selector-button, button[aria-label="Open calendar"]')[0]
  if (selectorButton) {
    if (isElementDisabled(selectorButton)) {
      throw new Error(`Cannot pick date ${target.iso} because the date picker is disabled.`)
    }
    const wrapper = selectorButton.closest('.date-picker-wrapper') ?? (scope instanceof Element ? scope : null)
    const isAlreadyOpen = wrapper?.getAttribute('data-open') === 'true' || selectorButton.getAttribute('aria-expanded') === 'true'
    if (!isAlreadyOpen) {
      selectorButton.click()
      await settle(flush)
    }
  }

  // Calendar or open DatePicker popover
  const popoverId = selectorButton?.getAttribute('aria-controls')
  const doc = rootDocument(container)
  const resolveCalendarScope = (): ParentNode => {
    if (popoverId) {
      const el = doc.getElementById(popoverId)
      if (el) return el
    }
    if (scope instanceof Node && !scope.isConnected) {
      return findDateScope(container, label)
    }
    return scope
  }
  let calendarScope: ParentNode = resolveCalendarScope()

  const hasCalendar = querySelfOrAll<HTMLButtonElement>(
    calendarScope,
    'button.calendar-day, button.date-picker-calendar-day, button[data-date]',
  ).length > 0

  if (hasCalendar) {
    // Use direct month/year pickers if rendered (Calendar showMonthAndYearPickers)
    const monthSelect = querySelfOrAll<HTMLSelectElement>(calendarScope, 'select[aria-label="Month"]')[0]
    const yearInput = querySelfOrAll<HTMLInputElement>(calendarScope, 'input[aria-label="Year"]')[0]
    if (monthSelect && yearInput && !isElementDisabled(monthSelect) && !isElementDisabled(yearInput)) {
      setInputValue(yearInput, String(target.year))
      dispatchInputAndChange(yearInput)
      await settle(flush)
      setSelectValue(monthSelect, String(target.month))
      dispatchInputAndChange(monthSelect)
      await settle(flush)
      calendarScope = resolveCalendarScope()
    }

    const targetMonthKey = target.year * 12 + (target.month - 1)
    let dayButton = findVisibleDayButton(calendarScope, target.iso)

    let steps = 0
    while (!dayButton && steps < maxMonthSteps) {
      const currentMonthKey = currentDisplayedMonthKey(calendarScope)
      if (currentMonthKey === null) break
      const direction = targetMonthKey < currentMonthKey ? 'Previous month' : 'Next month'
      const navBtn = querySelfOrAll<HTMLButtonElement>(calendarScope, `button[aria-label="${direction}"]`)[0]
      if (!navBtn || isElementDisabled(navBtn)) {
        throw new Error(`Cannot navigate calendar to ${target.iso}: "${direction}" button is unavailable or disabled.`)
      }
      navBtn.click()
      await settle(flush)
      calendarScope = resolveCalendarScope()
      steps++
      dayButton = findVisibleDayButton(calendarScope, target.iso)
    }

    if (!dayButton) {
      throw new Error(`Date ${target.iso} was not found in the calendar after ${steps} month navigation steps.`)
    }
    if (isElementDisabled(dayButton) || dayButton.getAttribute('data-unavailable') === 'true') {
      throw new Error(`Date ${target.iso} is disabled or unavailable.`)
    }
    dayButton.click()
    await settle(flush)
    return target.iso
  }

  // Segmented DateInput fallback
  const segments = querySelfOrAll<HTMLInputElement>(scope, 'input.date-input-segment[data-segment]')
  if (segments.length > 0) {
    const byType = new Map<string, HTMLInputElement>()
    for (const seg of segments) {
      const type = seg.getAttribute('data-segment')
      if (type) byType.set(type, seg)
    }
    const ordered: Array<[string, string]> = [
      ['year', String(target.year).padStart(4, '0')],
      ['month', String(target.month).padStart(2, '0')],
      ['day', String(target.day).padStart(2, '0')],
    ]
    for (const [type, val] of ordered) {
      const seg = byType.get(type)
      if (!seg) continue
      if (isElementDisabled(seg) || seg.readOnly) {
        throw new Error(`Cannot set ${type} segment on DateInput because it is disabled or read-only.`)
      }
      seg.focus()
      setInputValue(seg, val)
      dispatchInputAndChange(seg)
      await flushMicrotasks()
    }
    return target.iso
  }

  // Native <input type="date"> inside container
  const nativeDate = querySelfOrAll<HTMLInputElement>(scope, 'input[type="date"]')[0]
  if (nativeDate) {
    if (isElementDisabled(nativeDate)) throw new Error(`Cannot pick date ${target.iso} because the input is disabled.`)
    setInputValue(nativeDate, target.iso)
    dispatchInputAndChange(nativeDate)
    await flushMicrotasks()
    return nativeDate.value
  }

  throw new Error(`No DatePicker, Calendar, DateInput, or <input type="date"> found in container.`)
}

/* ── Autocomplete ─────────────────────────────── */

/**
 * Type a query (optional) and pick an option in a umstack `Autocomplete` or `MultiAutocomplete`.
 * Returns the selected option's value or label.
 */
export async function chooseInAutocomplete(
  container: ParentNode | HTMLElement,
  option: TextMatcher,
  options: AutocompleteOptions = {},
): Promise<string> {
  const { label, query } = options
  const comboboxes = querySelfOrAll<HTMLInputElement>(container, 'input[role="combobox"]')
  const input = findByMatcher(comboboxes, label)
  if (!input) {
    throw new Error(label ? `No autocomplete matching ${describeMatcher(label)} found.` : 'No autocomplete combobox found.')
  }
  if (isElementDisabled(input) || input.readOnly) {
    throw new Error(`Cannot choose ${describeMatcher(option)} because the autocomplete is disabled or read-only.`)
  }

  input.focus()
  input.dispatchEvent(new FocusEvent('focus', { bubbles: false }))
  input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  await flushMicrotasks()

  const searchText = query ?? (typeof option === 'string' ? option : undefined)
  if (searchText !== undefined) {
    setInputValue(input, searchText)
    dispatchInputAndChange(input)
    await flushMicrotasks()
  }

  const doc = rootDocument(container)
  const listboxId = input.getAttribute('aria-controls')
  const listbox = (listboxId ? doc.getElementById(listboxId) : null) ?? container
  const optionEls = querySelfOrAll<HTMLElement>(listbox, '[role="option"]')

  const match = optionEls.find(el => matchesText(el.textContent, option))
    ?? optionEls.find(el => matchesText(el.getAttribute('data-value'), option))
    ?? optionEls.find(el => matchesTextLoose(el.textContent, option))

  if (!match) {
    const available = optionEls.map(el => JSON.stringify(normalizeSpace(el.textContent))).join(', ')
    throw new Error(`Autocomplete option ${describeMatcher(option)} not found. Available options: ${available || '(none)'}`)
  }
  if (isElementDisabled(match)) {
    throw new Error(`Autocomplete option ${describeMatcher(option)} is disabled.`)
  }

  match.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
  match.click()
  await flushMicrotasks()
  return match.getAttribute('data-value') ?? normalizeSpace(match.textContent)
}

/* ── Tabs ─────────────────────────────────────── */

/** Activate a tab by its label or `data-key` and return its associated `[role="tabpanel"]` element. */
export async function selectTab(
  container: ParentNode | HTMLElement,
  tab: TextMatcher,
): Promise<HTMLElement | null> {
  const tabs = querySelfOrAll<HTMLElement>(container, '[role="tab"]')
  const match = tabs.find(el => matchesText(el.textContent, tab))
    ?? tabs.find(el => matchesText(el.getAttribute('data-key'), tab))
    ?? tabs.find(el => matchesTextLoose(el.textContent, tab))

  if (!match) {
    const available = tabs.map(el => JSON.stringify(normalizeSpace(el.textContent))).join(', ')
    throw new Error(`Tab ${describeMatcher(tab)} not found. Available tabs: ${available || '(none)'}`)
  }
  if (isElementDisabled(match)) {
    throw new Error(`Tab ${describeMatcher(tab)} is disabled.`)
  }

  match.focus()
  match.click()
  await flushMicrotasks()

  const panelId = match.getAttribute('aria-controls')
  const doc = rootDocument(container)
  return panelId ? doc.getElementById(panelId) : null
}

/* ── Checkboxes, Switches, and Radios ─────────── */

/** Toggle or set a `Checkbox` (`<input type="checkbox">` not styled as a switch). Returns the new checked state. */
export async function toggleCheckbox(
  container: ParentNode | HTMLElement,
  label?: TextMatcher,
  options: ToggleOptions = {},
): Promise<boolean> {
  const checkboxes = querySelfOrAll<HTMLInputElement>(container, 'input[type="checkbox"]:not([role="switch"])')
  const input = findByMatcher(checkboxes, label)
  if (!input) {
    throw new Error(label ? `No checkbox matching ${describeMatcher(label)} found.` : 'No checkbox found in container.')
  }
  if (isElementDisabled(input)) {
    throw new Error(`Checkbox ${describeMatcher(label ?? accessibleName(input))} is disabled.`)
  }
  if (options.checked === undefined || input.checked !== options.checked) {
    input.click()
    await flushMicrotasks()
  }
  return input.checked
}

/** Toggle or set a `Switch` (`input[role="switch"]` or `[role="switch"]`). Returns the new checked state. */
export async function toggleSwitch(
  container: ParentNode | HTMLElement,
  label?: TextMatcher,
  options: ToggleOptions = {},
): Promise<boolean> {
  const switches = querySelfOrAll<HTMLElement>(container, 'input[type="checkbox"][role="switch"], [role="switch"]')
  const control = findByMatcher(switches, label)
  if (!control) {
    throw new Error(label ? `No switch matching ${describeMatcher(label)} found.` : 'No switch found in container.')
  }
  if (isElementDisabled(control)) {
    throw new Error(`Switch ${describeMatcher(label ?? accessibleName(control))} is disabled.`)
  }
  const current = control instanceof HTMLInputElement
    ? control.checked
    : control.getAttribute('aria-checked') === 'true'
  if (options.checked === undefined || current !== options.checked) {
    control.click()
    await flushMicrotasks()
  }
  return control instanceof HTMLInputElement
    ? control.checked
    : control.getAttribute('aria-checked') === 'true'
}

/** Choose a radio option by label or value. Returns the chosen radio's value. */
export async function chooseRadio(
  container: ParentNode | HTMLElement,
  option: TextMatcher,
): Promise<string> {
  const radios = querySelfOrAll<HTMLInputElement>(container, 'input[type="radio"]')
  const match = radios.find(el => matchesText(accessibleName(el), option))
    ?? radios.find(el => matchesText(el.value, option))
    ?? radios.find(el => matchesTextLoose(accessibleName(el), option))

  if (!match) {
    const available = radios.map(el => `${JSON.stringify(accessibleName(el))} (value=${JSON.stringify(el.value)})`).join(', ')
    throw new Error(`Radio option ${describeMatcher(option)} not found. Available radios: ${available || '(none)'}`)
  }
  if (isElementDisabled(match)) {
    throw new Error(`Radio option ${describeMatcher(option)} is disabled.`)
  }
  match.click()
  await flushMicrotasks()
  return match.value
}

/* ── Dropdown / Menu ──────────────────────────── */

/** Open a `Dropdown` or `Menu` (if a trigger is present and closed) and activate a matching menu item. */
export async function chooseMenuItem(
  container: ParentNode | HTMLElement,
  item: TextMatcher,
  options: MenuOptions = {},
): Promise<HTMLElement> {
  const triggers = querySelfOrAll<HTMLElement>(container, '[aria-haspopup="menu"], .dropdown-trigger')
  const trigger = findByMatcher(triggers, options.trigger)

  if (trigger && trigger.getAttribute('aria-expanded') !== 'true') {
    if (isElementDisabled(trigger)) {
      throw new Error(`Cannot open menu for ${describeMatcher(item)} because the trigger is disabled.`)
    }
    trigger.click()
    await flushMicrotasks()
  }

  const doc = rootDocument(container)
  const menuId = trigger?.getAttribute('aria-controls') ?? trigger?.getAttribute('popovertarget')
  const menuScope: ParentNode = (menuId ? doc.getElementById(menuId) : null) ?? container
  const items = querySelfOrAll<HTMLElement>(menuScope, '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], .dropdown-item')

  const match = items.find(el => matchesText(el.textContent, item))
    ?? items.find(el => matchesText(el.getAttribute('data-key'), item))
    ?? items.find(el => matchesTextLoose(el.textContent, item))

  if (!match) {
    const available = items.map(el => JSON.stringify(normalizeSpace(el.textContent))).join(', ')
    throw new Error(`Menu item ${describeMatcher(item)} not found. Available items: ${available || '(none)'}`)
  }
  if (isElementDisabled(match)) {
    throw new Error(`Menu item ${describeMatcher(item)} is disabled.`)
  }
  match.click()
  await flushMicrotasks()
  return match
}

/* ── Dialog / Modal / Drawer / AlertDialog ────── */

/** Return the currently open `<dialog[open]>`, `[role="dialog"]`, or `[role="alertdialog"]` element, if any. */
export function getOpenDialog(container: ParentNode = document): HTMLElement | null {
  const nativeDialogs = querySelfOrAll<HTMLDialogElement>(container, 'dialog[open]')
  if (nativeDialogs.length > 0) return nativeDialogs[nativeDialogs.length - 1]!
  const ariaDialogs = querySelfOrAll<HTMLElement>(container, '[role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden])')
    .filter(el => el.getAttribute('data-open') === 'true' || el.matches(':popover-open') || !el.hasAttribute('popover'))
  return ariaDialogs[ariaDialogs.length - 1] ?? null
}

/** Click a dialog trigger button and return the newly opened dialog element. */
export async function openDialog(
  container: ParentNode | HTMLElement,
  triggerLabel?: TextMatcher,
): Promise<HTMLElement> {
  const buttons = querySelfOrAll<HTMLElement>(container, 'button, [role="button"]')
  const trigger = findByMatcher(buttons, triggerLabel)
  if (!trigger) {
    throw new Error(triggerLabel ? `No button matching ${describeMatcher(triggerLabel)} found.` : 'No dialog trigger button found.')
  }
  trigger.click()
  await flushMicrotasks()
  const dialog = getOpenDialog(rootDocument(container))
  if (!dialog) {
    throw new Error('Dialog did not open after clicking trigger.')
  }
  return dialog
}

/** Close the currently open dialog via its close button or Escape key. */
export async function closeDialog(
  container: ParentNode | HTMLElement = document,
  options: DialogOptions = {},
): Promise<void> {
  const { method = 'auto' } = options
  const dialog = getOpenDialog(container) ?? (container instanceof HTMLElement && (container.tagName === 'DIALOG' || container.getAttribute('role') === 'dialog' || container.getAttribute('role') === 'alertdialog') ? container : null)
  if (!dialog) {
    throw new Error('No open dialog found to close.')
  }
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-dialog-close], button.modal-close-btn, button.drawer-close-btn, button[aria-label="Close"]')
  if (method === 'button' || (method === 'auto' && closeBtn && !closeBtn.hidden && !closeBtn.disabled)) {
    if (!closeBtn || closeBtn.hidden) throw new Error('Dialog has no visible close button.')
    closeBtn.click()
    await flushMicrotasks()
    return
  }
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  dialog.dispatchEvent(new Event('cancel', { bubbles: false, cancelable: true }))
  await flushMicrotasks()
}

/* ── Text Fields, MoneyField, OTP, Accordion ──── */

/** Fill a text `<input>` or `<textarea>` matched by label, name, or placeholder. */
export async function fillField(
  container: ParentNode | HTMLElement,
  value: string,
  options: FieldOptions = {},
): Promise<HTMLInputElement | HTMLTextAreaElement> {
  const { label, blur = false } = options
  const fields = querySelfOrAll<HTMLInputElement | HTMLTextAreaElement>(
    container,
    'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not(.date-input-proxy), textarea',
  ).filter(el => !isHiddenElement(el))
  const field = findByMatcher(fields, label)
  if (!field) {
    throw new Error(label ? `No field matching ${describeMatcher(label)} found.` : 'No input or textarea found in container.')
  }
  if (isElementDisabled(field) || field.readOnly) {
    throw new Error(`Field ${describeMatcher(label ?? accessibleName(field))} is disabled or read-only.`)
  }
  field.focus()
  setInputValue(field, value)
  dispatchInputAndChange(field)
  if (blur) dispatchBlur(field)
  await flushMicrotasks()
  return field
}

/** Fill a `MoneyField` amount (and optionally switch its currency). Returns the canonical input value. */
export async function fillMoneyField(
  container: ParentNode | HTMLElement,
  amount: string,
  options: MoneyFieldOptions = {},
): Promise<string> {
  const { label, currency, blur = true } = options
  if (currency) {
    const currencySelect = querySelfOrAll<HTMLSelectElement>(container, 'select.money-field-currency, select[aria-label*="Currency" i]')[0]
    if (currencySelect) {
      setSelectValue(currencySelect, currency)
      dispatchInputAndChange(currencySelect)
      await flushMicrotasks()
    }
  }
  const amountInputs = querySelfOrAll<HTMLInputElement>(container, 'input.money-field-input, input[inputmode="decimal"]')
  const input = findByMatcher(amountInputs, label)
  if (!input) {
    throw new Error(label ? `No MoneyField matching ${describeMatcher(label)} found.` : 'No MoneyField input found.')
  }
  if (isElementDisabled(input) || input.readOnly) {
    throw new Error('MoneyField is disabled or read-only.')
  }
  input.focus()
  setInputValue(input, amount)
  dispatchInputAndChange(input)
  if (blur) dispatchBlur(input)
  await flushMicrotasks()
  return input.value
}

/** Enter a code across `InputOtp` slot inputs. Returns the combined code string. */
export async function fillOtp(
  container: ParentNode | HTMLElement,
  code: string,
): Promise<string> {
  const slots = querySelfOrAll<HTMLInputElement>(container, 'input.input-otp-slot, .input-otp input[maxlength="1"]')
  if (slots.length === 0) {
    throw new Error('No InputOtp slot inputs found in container.')
  }
  const chars = Array.from(code)
  for (let i = 0; i < Math.min(chars.length, slots.length); i++) {
    const slot = slots[i]!
    if (isElementDisabled(slot)) throw new Error(`OTP slot ${i} is disabled.`)
    slot.focus()
    setInputValue(slot, chars[i]!)
    dispatchInputAndChange(slot)
    await flushMicrotasks()
  }
  return slots.map(slot => slot.value).join('')
}

/** Toggle an `Accordion` item by its heading/summary text. Returns whether the item is now expanded. */
export async function toggleAccordionItem(
  container: ParentNode | HTMLElement,
  heading: TextMatcher,
): Promise<boolean> {
  const triggers = querySelfOrAll<HTMLElement>(container, 'summary, .accordion-trigger, button[aria-expanded]')
  const match = triggers.find(el => matchesText(el.textContent, heading))
    ?? triggers.find(el => matchesTextLoose(el.textContent, heading))

  if (!match) {
    const available = triggers.map(el => JSON.stringify(normalizeSpace(el.textContent))).join(', ')
    throw new Error(`Accordion item ${describeMatcher(heading)} not found. Available items: ${available || '(none)'}`)
  }
  if (isElementDisabled(match)) {
    throw new Error(`Accordion item ${describeMatcher(heading)} is disabled.`)
  }
  match.click()
  await flushMicrotasks()
  const details = match.closest('details')
  if (details) return details.open
  return match.getAttribute('aria-expanded') === 'true'
}

/* ── Forms and Toasts ─────────────────────────── */

/** Submit a `<form>` via `requestSubmit()` (falling back to a cancelable `submit` event in jsdom). */
export async function submitForm(formOrContainer: ParentNode | HTMLFormElement): Promise<void> {
  const form = formOrContainer instanceof HTMLFormElement
    ? formOrContainer
    : formOrContainer.querySelector<HTMLFormElement>('form')
  if (!form) throw new Error('No <form> element found to submit.')
  if (typeof form.requestSubmit === 'function') {
    form.requestSubmit()
  } else {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  }
  await flushMicrotasks()
}

/** Reset a `<form>` and wait for microtasks so component reset handlers settle. */
export async function resetForm(formOrContainer: ParentNode | HTMLFormElement): Promise<void> {
  const form = formOrContainer instanceof HTMLFormElement
    ? formOrContainer
    : formOrContainer.querySelector<HTMLFormElement>('form')
  if (!form) throw new Error('No <form> element found to reset.')
  form.reset()
  await flushMicrotasks()
}

/** Read the visible validation error message for a field or container. */
export function getFieldError(container: ParentNode | HTMLElement, label?: TextMatcher): string {
  const doc = rootDocument(container)
  if (label) {
    const controls = querySelfOrAll<HTMLElement>(container, 'input, select, textarea, [role="combobox"], [role="group"]')
    const control = findByMatcher(controls, label)
    if (control) {
      const errorMessageId = control.getAttribute('aria-errormessage')
      if (errorMessageId) {
        const text = normalizeSpace(doc.getElementById(errorMessageId)?.textContent)
        if (text) return text
      }
      const describedBy = control.getAttribute('aria-describedby')
      if (describedBy) {
        for (const id of describedBy.trim().split(/\s+/)) {
          const el = doc.getElementById(id)
          if (el && !isHiddenElement(el) && (el.className.includes('error') || el.hasAttribute('data-invalid') || control.getAttribute('aria-invalid') === 'true')) {
            const text = normalizeSpace(el.textContent)
            if (text) return text
          }
        }
      }
    }
  }
  const errorEl = querySelfOrAll<HTMLElement>(
    container,
    '[class$="-error"]:not([hidden]), [data-invalid] [role="alert"], [role="alert"]:not([hidden])',
  ).find(el => !isHiddenElement(el) && normalizeSpace(el.textContent).length > 0)
  return normalizeSpace(errorEl?.textContent)
}

/** Return visible toast elements currently mounted in `container` (default `document`). */
export function getToasts(container: ParentNode = document): HTMLElement[] {
  return querySelfOrAll<HTMLElement>(container, '.toast, [data-toast], [role="status"].toast')
    .filter(el => !isHiddenElement(el))
}

/** Dismiss a toast matching `matcher` (or the first visible toast). Returns `true` if a toast was dismissed. */
export async function dismissToast(
  container: ParentNode = document,
  matcher?: TextMatcher,
): Promise<boolean> {
  const toasts = getToasts(container)
  const target = matcher ? toasts.find(el => matchesTextLoose(el.textContent, matcher)) : toasts[0]
  if (!target) return false
  const closeBtn = target.querySelector<HTMLButtonElement>('button.toast-close, button[aria-label*="Close" i], button[aria-label*="Dismiss" i]')
  if (!closeBtn) return false
  closeBtn.click()
  await flushMicrotasks()
  return true
}
