import '@umstack/core/css/calendar'
import { CalendarState, isRtl } from '@umstack/core'
import type { CalendarLabels, CalendarMonth, CalendarOptions, CalendarIdentifier, CalendarSelectionMode, DayOfWeek } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let calendarId = 0

function parseDateArray(raw: string | null): string[] | undefined {
  if (!raw) return
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string')
  } catch { /* An invalid attribute contributes no dates. */ }
  return
}

interface MonthGridDom {
  table: HTMLTableElement
  headers: HTMLTableCellElement[]
  body: HTMLTableSectionElement
  rows: { tr: HTMLTableRowElement; cells: { td: HTMLTableCellElement; button: HTMLButtonElement }[] }[]
}

export class UmCalendar extends HTMLElement {
  static observedAttributes = ['selection-mode', 'value', 'default-value', 'values', 'default-values', 'max-selected', 'focused-value', 'locale', 'calendar', 'first-day-of-week', 'visible-months', 'fixed-weeks', 'min', 'max', 'unavailable-dates', 'disabled', 'readonly', 'show-month-and-year-pickers', 'label', 'aria-label', 'color', 'description', 'error-message']
  private _state: CalendarState | undefined
  private _root: HTMLDivElement | undefined
  private _months: HTMLDivElement | undefined
  private _title: HTMLDivElement | undefined
  private _previous: HTMLButtonElement | undefined
  private _next: HTMLButtonElement | undefined
  private _picker: HTMLDivElement | undefined
  private _month: HTMLSelectElement | undefined
  private _year: HTMLInputElement | undefined
  private _status: HTMLParagraphElement | undefined
  private _helper: HTMLParagraphElement | undefined
  private _labels: Partial<CalendarLabels> | undefined
  private _predicate: CalendarOptions['isDateUnavailable']
  private _monthOptionsKey = ''
  private _grids: MonthGridDom[] = []
  private _stopI18n: (() => void) | undefined

  connectedCallback() {
    if (!this._state) {
      this._state = new CalendarState({
        ...this._options(),
        defaultValue: this.getAttribute('value') ?? this.getAttribute('default-value') ?? '',
        defaultValues: parseDateArray(this.getAttribute('values')) ?? parseDateArray(this.getAttribute('default-values')),
        defaultFocusedValue: this.getAttribute('focused-value') ?? undefined,
      })
    }
    if (!this._root) this._build()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._patch())
    this._patch()
  }
  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
  }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (!this._state || old === value) return
    if (name === 'value') this._state.setValue(value ?? '')
    if (name === 'values') this._state.setValues(parseDateArray(value) ?? [])
    if (name === 'focused-value' && value) this._state.focus(value)
    this._patch()
  }
  get value() { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    if (this._state && this._state.value !== value) { this._state.setValue(value); this._patch() }
    this.setAttribute('value', value)
  }
  get values(): string[] {
    return this._state?.values ?? parseDateArray(this.getAttribute('values')) ?? parseDateArray(this.getAttribute('default-values')) ?? []
  }
  set values(values: readonly string[]) {
    this._state?.setValues(values)
    this.setAttribute('values', JSON.stringify([...values]))
    this._patch()
  }
  get focusedValue() { return this._state?.focusedValue ?? '' }
  get isDateUnavailable() { return this._predicate }
  set isDateUnavailable(value: CalendarOptions['isDateUnavailable']) { this._predicate = value; if (this._root) this._patch() }
  /** Texts for `selection-mode="multiple"`. */
  get labels(): Partial<CalendarLabels> { return this._labels ?? {} }
  set labels(value: Partial<CalendarLabels> | undefined) { this._labels = value; if (this._root) this._patch() }
  focusDate(value?: string) {
    if (!this._state) return
    if (value) this._state.focus(value)
    this._patch()
    this._root!.querySelector<HTMLButtonElement>('[data-date][tabindex="0"]')?.focus()
  }
  private _options(): CalendarOptions {
    let unavailableDates: string[] = []
    const raw = this.getAttribute('unavailable-dates')
    if (raw) {
      try {
        const value = JSON.parse(raw)
        if (Array.isArray(value)) unavailableDates = value.filter(item => typeof item === 'string')
      } catch { /* An invalid attribute contributes no unavailable dates. */ }
    }
    const i18n = getElementI18n(this)
    const rawMaxSelected = this.getAttribute('max-selected')
    const maxSelected = rawMaxSelected !== null && rawMaxSelected !== '' ? Number(rawMaxSelected) : undefined
    return {
      selectionMode: (this.getAttribute('selection-mode') as CalendarSelectionMode | null) ?? undefined,
      maxSelected: Number.isInteger(maxSelected) ? maxSelected : undefined,
      locale: this.getAttribute('locale') ?? i18n.locale, calendar: this.getAttribute('calendar') as CalendarIdentifier | undefined,
      firstDayOfWeek: this.getAttribute('first-day-of-week') as DayOfWeek | undefined,
      labels: this._labels,
      visibleMonths: Number(this.getAttribute('visible-months') ?? 1), fixedWeeks: this.hasAttribute('fixed-weeks'),
      min: this.getAttribute('min') ?? undefined, max: this.getAttribute('max') ?? undefined,
      disabled: this.hasAttribute('disabled'), readOnly: this.hasAttribute('readonly'), unavailableDates, isDateUnavailable: this._predicate,
    }
  }
  private _build() {
    const root = this._root = document.createElement('div')
    root.className = 'calendar'
    root.setAttribute('role', 'group')
    const header = document.createElement('div')
    header.className = 'calendar-header'
    const button = (label: string, text: string, direction: -1 | 1) => {
      const node = document.createElement('button')
      node.type = 'button'
      node.className = 'calendar-nav-button'
      node.setAttribute('aria-label', label)
      node.textContent = text
      node.addEventListener('click', () => { this._state!.page(direction); this._patch(); this._notifyFocus() })
      return node
    }
    this._previous = button('Previous month', '‹', -1)
    this._next = button('Next month', '›', 1)
    this._title = document.createElement('div')
    this._title.className = 'calendar-title'
    this._title.setAttribute('aria-live', 'polite')
    this._title.setAttribute('aria-atomic', 'true')
    header.append(this._previous, this._title, this._next)
    this._picker = document.createElement('div')
    this._picker.className = 'calendar-pickers'
    this._month = document.createElement('select')
    this._month.setAttribute('aria-label', 'Month')
    this._year = document.createElement('input')
    this._year.type = 'number'
    this._year.setAttribute('aria-label', 'Year')
    this._year.min = '1'
    const pick = () => { this._state!.setMonthYear(Number(this._month!.value), Number(this._year!.value)); this._patch(); this._notifyFocus() }
    this._month.addEventListener('change', pick)
    this._year.addEventListener('change', pick)
    this._picker.append(this._month, this._year)
    this._months = document.createElement('div')
    this._months.className = 'calendar-months'
    // Single delegated click listener instead of 42 per-cell listeners per month.
    this._months.addEventListener('click', event => {
      const dayBtn = (event.target as Element | null)?.closest?.<HTMLButtonElement>('button[data-date]')
      if (!dayBtn || !this._months!.contains(dayBtn)) return
      if (this._state!.selectionMode === 'multiple') {
        const values = this._state!.toggle(dayBtn.dataset.date!)
        this._patch()
        if (values === undefined) return
        this.dispatchEvent(new CustomEvent('um-values-change', { detail: { values }, bubbles: true, composed: true }))
        return
      }
      const value = this._state!.select(dayBtn.dataset.date!)
      if (value === undefined) return
      this._patch()
      this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
    })
    this._status = document.createElement('p')
    this._status.className = 'calendar-status'
    this._status.setAttribute('role', 'status')
    this._helper = document.createElement('p')
    this._helper.className = 'calendar-helper'
    this._helper.id = `um-calendar-${++calendarId}-helper`
    root.append(header, this._picker, this._months, this._status, this._helper)
    root.addEventListener('keydown', event => {
      if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute('data-date')) return
      const key = event.key
      if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown'
        && key !== 'Home' && key !== 'End' && key !== 'PageUp' && key !== 'PageDown') return
      const rtl = (key === 'ArrowLeft' || key === 'ArrowRight') && isRtl(root)
      if (this._state!.key(key, event.shiftKey, rtl)) {
        event.preventDefault()
        this._patch()
        root.querySelector<HTMLButtonElement>('[data-date][tabindex="0"]')?.focus()
        this._notifyFocus()
      }
    })
    root.addEventListener('focusin', event => {
      const value = (event.target as HTMLElement).dataset.date
      if (value && value !== this._state!.focusedValue) {
        this._state!.focus(value)
        for (const button of root.querySelectorAll<HTMLButtonElement>('[data-date]')) button.tabIndex = button === event.target ? 0 : -1
        this._notifyFocus()
      }
    })
    this.replaceChildren(root)
  }
  private _createMonthGrid(): MonthGridDom {
    const table = document.createElement('table')
    table.className = 'calendar-grid'
    table.setAttribute('role', 'grid')
    const headRow = table.createTHead().insertRow()
    const headers: HTMLTableCellElement[] = []
    for (let i = 0; i < 7; i++) {
      const th = document.createElement('th')
      th.scope = 'col'
      headRow.appendChild(th)
      headers.push(th)
    }
    const body = table.createTBody()
    return { table, headers, body, rows: [] }
  }
  private _patchMonthGrid(grid: MonthGridDom, month: CalendarMonth, readOnlyStr: string, multiple: boolean) {
    if (grid.table.getAttribute('aria-label') !== month.title) grid.table.setAttribute('aria-label', month.title)
    if (grid.table.getAttribute('aria-readonly') !== readOnlyStr) grid.table.setAttribute('aria-readonly', readOnlyStr)
    if (multiple) {
      if (grid.table.getAttribute('aria-multiselectable') !== 'true') grid.table.setAttribute('aria-multiselectable', 'true')
    } else if (grid.table.hasAttribute('aria-multiselectable')) {
      grid.table.removeAttribute('aria-multiselectable')
    }
    for (let i = 0; i < 7; i++) {
      const th = grid.headers[i]!
      const weekday = month.weekdays[i]!
      if (th.abbr !== weekday.long) th.abbr = weekday.long
      if (th.textContent !== weekday.short) th.textContent = weekday.short
    }
    const weekCount = month.weeks.length
    while (grid.rows.length < weekCount) {
      const tr = grid.body.insertRow()
      const cells: { td: HTMLTableCellElement; button: HTMLButtonElement }[] = []
      for (let d = 0; d < 7; d++) {
        const td = tr.insertCell()
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'calendar-day'
        td.appendChild(button)
        cells.push({ td, button })
      }
      grid.rows.push({ tr, cells })
    }
    while (grid.rows.length > weekCount) {
      grid.rows.pop()!.tr.remove()
    }
    for (let w = 0; w < weekCount; w++) {
      const week = month.weeks[w]!
      const row = grid.rows[w]!
      for (let d = 0; d < 7; d++) {
        const day = week[d]!
        const { td, button } = row.cells[d]!
        const selectedStr = String(day.selected)
        if (td.getAttribute('aria-selected') !== selectedStr) td.setAttribute('aria-selected', selectedStr)
        if (button.dataset.date !== day.value) button.dataset.date = day.value
        if (button.textContent !== day.text) button.textContent = day.text
        const tabIndex = day.focused && !day.disabled ? '0' : '-1'
        if (button.getAttribute('tabindex') !== tabIndex) button.setAttribute('tabindex', tabIndex)
        if (button.disabled !== day.disabled) button.disabled = day.disabled
        if (button.getAttribute('aria-label') !== day.label) button.setAttribute('aria-label', day.label)
        const ariaDisabled = String(day.disabled || day.unavailable)
        if (button.getAttribute('aria-disabled') !== ariaDisabled) button.setAttribute('aria-disabled', ariaDisabled)
        if (day.today) {
          if (button.getAttribute('aria-current') !== 'date') button.setAttribute('aria-current', 'date')
        } else if (button.hasAttribute('aria-current')) {
          button.removeAttribute('aria-current')
        }
        setFlag(button, 'selected', day.selected)
        setFlag(button, 'today', day.today)
        setFlag(button, 'outside', day.outside)
        setFlag(button, 'unavailable', day.unavailable)
      }
    }
  }
  private _notifyFocus() { this.dispatchEvent(new CustomEvent('um-focus-change', { detail: { value: this.focusedValue }, bubbles: true, composed: true })) }
  private _patch() {
    if (!this._root || !this._state) return
    const i18n = getElementI18n(this)
    this._state.sync(this._options())
    const root = this._root
    const label = this.getAttribute('aria-label') || this.getAttribute('label') || i18n.t('calendar.label', 'Calendar')
    if (root.getAttribute('aria-label') !== label) root.setAttribute('aria-label', label)
    this._previous!.setAttribute('aria-label', i18n.t('calendar.previousMonth', 'Previous month'))
    this._next!.setAttribute('aria-label', i18n.t('calendar.nextMonth', 'Next month'))
    this._month!.setAttribute('aria-label', i18n.t('calendar.month', 'Month'))
    this._year!.setAttribute('aria-label', i18n.t('calendar.year', 'Year'))
    const disabledStr = String(this.hasAttribute('disabled'))
    if (root.getAttribute('aria-disabled') !== disabledStr) root.setAttribute('aria-disabled', disabledStr)
    const color = this.getAttribute('color') || 'primary'
    if (root.dataset.color !== color) root.dataset.color = color
    this._previous!.disabled = this._state.previousDisabled
    this._next!.disabled = this._state.nextDisabled
    const months = this._state.months
    const title = months.length === 1 ? months[0]!.title : months.map(month => month.title).join(' – ')
    if (this._title!.textContent !== title) this._title!.textContent = title
    const showPickers = this.hasAttribute('show-month-and-year-pickers')
    this._picker!.hidden = !showPickers
    if (showPickers || this._month!.options.length === 0) {
      const optionsKey = `${this._state.locale}|${this.getAttribute('calendar') ?? ''}|${this._state.year}|${this._state.monthsInYear}`
      if (optionsKey !== this._monthOptionsKey) {
        this._monthOptionsKey = optionsKey
        const count = this._state.monthsInYear
        const options = Array.from({ length: count }, (_, index) => new Option(this._state!.monthLabel(index + 1), String(index + 1)))
        this._month!.replaceChildren(...options)
      }
    }
    this._month!.value = String(this._state.month)
    this._year!.value = String(this._state.year)
    this._year!.max = String(this._state.yearsInEra)
    this._month!.disabled = this._year!.disabled = this.hasAttribute('disabled')
    const { status } = this._state
    if (this._status!.textContent !== status) this._status!.textContent = status
    this._status!.hidden = !status
    const helperText = this.getAttribute('error-message') || this.getAttribute('description') || ''
    if (this._helper!.textContent !== helperText) this._helper!.textContent = helperText
    this._helper!.hidden = !helperText
    if (this._helper!.hidden) root.removeAttribute('aria-describedby')
    else if (root.getAttribute('aria-describedby') !== this._helper!.id) root.setAttribute('aria-describedby', this._helper!.id)
    this._helper!.toggleAttribute('data-invalid', this.hasAttribute('error-message'))

    const readOnlyStr = String(this.hasAttribute('readonly'))
    const hadDayFocus = document.activeElement instanceof HTMLElement && root.contains(document.activeElement) && document.activeElement.hasAttribute('data-date')
    while (this._grids.length < months.length) {
      const grid = this._createMonthGrid()
      this._grids.push(grid)
      this._months!.appendChild(grid.table)
    }
    while (this._grids.length > months.length) {
      this._grids.pop()!.table.remove()
    }
    const multiple = this._state.selectionMode === 'multiple'
    for (let i = 0; i < months.length; i++) {
      this._patchMonthGrid(this._grids[i]!, months[i]!, readOnlyStr, multiple)
    }
    if (hadDayFocus) {
      const target = root.querySelector<HTMLButtonElement>('[data-date][tabindex="0"]')
      if (target && document.activeElement !== target) target.focus()
    }
  }
}

function setFlag(el: HTMLElement, name: string, active: boolean) {
  if (active) {
    if (el.dataset[name] !== 'true') el.dataset[name] = 'true'
  } else if (name in el.dataset) {
    delete el.dataset[name]
  }
}
