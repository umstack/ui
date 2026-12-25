import '@umstack/core/css/repeat-rule'
import { accessibilityAttributes, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { DayOfWeek, RepeatRuleLabels, RepeatRuleOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { RepeatRuleLabels }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function parseJsonStrings(raw: string | null): string[] | undefined {
  if (!raw) return
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string')
  } catch { /* ignore invalid JSON */ }
  return
}

function syncOptions(select: HTMLSelectElement, items: readonly { value: string | number; label: string }[]) {
  const same = select.options.length === items.length
    && items.every((item, index) => select.options[index]!.value === String(item.value) && select.options[index]!.text === item.label)
  if (!same) select.replaceChildren(...items.map(item => new Option(item.label, String(item.value))))
}

/** A control with its visible caption. The accessible name stays on the control and starts with the field name. */
function field(control: HTMLInputElement | HTMLSelectElement) {
  const wrapper = el('label', 'repeat-rule-field')
  const caption = el('span', 'repeat-rule-field-label')
  wrapper.append(caption, control)
  return { wrapper, caption, control }
}

/** Repeat rule field producing RFC 5545 RRULE text, a localized summary, and the next 5 dates preview. */
export class UmRepeatRule extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'start-date', 'min', 'max', 'unavailable-dates',
    'preview-count', 'locale', 'first-day-of-week', 'name', 'label', 'description', 'error-message',
    'required', 'disabled', 'readonly', 'color', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-repeat-rule-${++UmRepeatRule._counter}`
  private _state: RepeatRuleState | undefined
  private _initialValue: string | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<RepeatRuleLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _formatSentence: RepeatRuleOptions['formatSentence']
  private _predicate: RepeatRuleOptions['isDateUnavailable']

  private readonly _root = el('div', 'repeat-rule')
  private readonly _label = el('span', 'repeat-rule-label')
  private readonly _primaryRow = el('div', 'repeat-rule-row')
  private readonly _freq = el('select', 'repeat-rule-select')
  private readonly _freqField = field(this._freq)
  private readonly _interval = el('input', 'repeat-rule-input')
  private readonly _intervalField = field(this._interval)
  private readonly _weeklyBox = el('div', 'repeat-rule-weekdays')
  private readonly _weekdayButtons: HTMLButtonElement[] = []
  private readonly _monthlyRow = el('div', 'repeat-rule-row')
  private readonly _monthlyMode = el('select', 'repeat-rule-select')
  private readonly _monthlyModeField = field(this._monthlyMode)
  private readonly _monthDay = el('select', 'repeat-rule-select')
  private readonly _monthDayField = field(this._monthDay)
  private readonly _ordinal = el('select', 'repeat-rule-select')
  private readonly _ordinalField = field(this._ordinal)
  private readonly _monthlyWeekday = el('select', 'repeat-rule-select')
  private readonly _monthlyWeekdayField = field(this._monthlyWeekday)
  private readonly _yearlyRow = el('div', 'repeat-rule-row')
  private readonly _yearMonth = el('select', 'repeat-rule-select')
  private readonly _yearMonthField = field(this._yearMonth)
  private readonly _yearDay = el('select', 'repeat-rule-select')
  private readonly _yearDayField = field(this._yearDay)
  private readonly _endRow = el('div', 'repeat-rule-row')
  private readonly _endMode = el('select', 'repeat-rule-select')
  private readonly _endModeField = field(this._endMode)
  private readonly _until = el('input', 'repeat-rule-input')
  private readonly _untilField = field(this._until)
  private readonly _count = el('input', 'repeat-rule-input')
  private readonly _countField = field(this._count)
  private readonly _summary = el('p', 'repeat-rule-summary')
  private readonly _previewBox = el('div', 'repeat-rule-preview-box')
  private readonly _previewHeading = el('p', 'repeat-rule-preview-heading')
  private readonly _previewList = el('ol', 'repeat-rule-preview')
  private readonly _previewEmpty = el('p', 'repeat-rule-preview-empty')
  private readonly _helper = el('div', 'repeat-rule-helper')
  private readonly _desc = el('p', 'repeat-rule-description')
  private readonly _error = el('p', 'repeat-rule-error')
  private readonly _status = el('p', 'repeat-rule-status')
  private readonly _hidden = el('input', 'repeat-rule-value')
  private readonly _proxy = el('input', 'repeat-rule-proxy')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? undefined
      this._state = new RepeatRuleState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectRepeatRule(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      render: () => this._render(),
    })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(next ?? '')
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get labels(): Partial<RepeatRuleLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<RepeatRuleLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  /** Writes the summary sentence, for languages other than English and Ukrainian. */
  get formatSentence() { return this._formatSentence }
  set formatSentence(fn: RepeatRuleOptions['formatSentence']) {
    this._formatSentence = fn
    this._render()
  }

  get isDateUnavailable() { return this._predicate }
  set isDateUnavailable(fn: RepeatRuleOptions['isDateUnavailable']) {
    this._predicate = fn
    this._render()
  }

  checkValidity() { return this._proxy.checkValidity() }
  reportValidity() { return this._proxy.reportValidity() }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): RepeatRuleOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const previewCount = attr('preview-count')
    return {
      defaultValue: attr('default-value') ?? this._initialValue,
      startDate: attr('start-date'),
      min: attr('min'),
      max: attr('max'),
      unavailableDates: parseJsonStrings(this.getAttribute('unavailable-dates')),
      isDateUnavailable: this._predicate,
      previewCount: previewCount ? Number(previewCount) : undefined,
      locale: attr('locale'),
      firstDayOfWeek: attr('first-day-of-week') as DayOfWeek | undefined,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: attr('label'),
      ariaLabel: attr('aria-label'),
      ariaLabelledby: attr('aria-labelledby'),
      ariaDescribedby: attr('aria-describedby'),
      description: attr('description'),
      errorMessage: attr('error-message'),
      validationBehavior: attr('validation-behavior') as ValidationBehavior | undefined,
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      formatSentence: this._formatSentence,
    }
  }

  private _build() {
    this._root.setAttribute('role', 'group')
    this._freq.dataset.rrField = 'freq'
    this._interval.type = 'number'
    this._interval.min = '1'
    this._interval.max = '999'
    this._interval.dataset.rrField = 'interval'
    this._primaryRow.append(this._freqField.wrapper, this._intervalField.wrapper)

    this._weeklyBox.setAttribute('role', 'group')

    this._monthlyMode.dataset.rrField = 'monthlyMode'
    this._monthDay.dataset.rrField = 'byMonthDay'
    this._ordinal.dataset.rrField = 'monthlyOrdinal'
    this._monthlyWeekday.dataset.rrField = 'monthlyWeekday'
    this._monthlyRow.append(this._monthlyModeField.wrapper, this._monthDayField.wrapper, this._ordinalField.wrapper, this._monthlyWeekdayField.wrapper)

    this._yearMonth.dataset.rrField = 'byMonth'
    this._yearDay.dataset.rrField = 'byMonthDay'
    this._yearlyRow.append(this._yearMonthField.wrapper, this._yearDayField.wrapper)

    this._endMode.dataset.rrField = 'endMode'
    this._until.type = 'date'
    this._until.dataset.rrField = 'until'
    this._count.type = 'number'
    this._count.min = '1'
    this._count.max = '9999'
    this._count.dataset.rrField = 'count'
    this._endRow.append(this._endModeField.wrapper, this._untilField.wrapper, this._countField.wrapper)

    this._previewBox.append(this._previewHeading, this._previewList, this._previewEmpty)

    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._desc, this._error)
    this._status.setAttribute('role', 'status')
    this._hidden.type = 'hidden'
    this._proxy.type = 'text'
    this._proxy.tabIndex = -1
    this._proxy.setAttribute('aria-hidden', 'true')

    this._root.append(
      this._label, this._primaryRow, this._weeklyBox, this._monthlyRow, this._yearlyRow,
      this._endRow, this._summary, this._previewBox, this._helper, this._status, this._hidden, this._proxy,
    )
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const locked = view.locked
    const { captions } = view
    // A hidden input is also disabled, because the browser checks its min and max and could not show the message.
    const show = ({ wrapper, caption }: ReturnType<typeof field>, visible: boolean, text: string) => {
      wrapper.hidden = !visible
      if (caption.textContent !== text) caption.textContent = text
      return visible
    }

    setData(this._root, 'color', this.getAttribute('color') || 'primary')
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._root, 'aria-disabled', disabled ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    show(this._freqField, true, captions.frequency)
    syncOptions(this._freq, view.frequencies)
    setAttr(this._freq, 'aria-label', view.frequencyLabel)
    this._freq.disabled = locked
    setAttr(this._interval, 'aria-label', view.intervalLabel)
    this._interval.disabled = disabled || !show(this._intervalField, view.editable, captions.interval)
    this._interval.readOnly = !!options.readOnly

    // Weekly buttons
    const isWeekly = view.frequency === 'WEEKLY'
    this._weeklyBox.hidden = !isWeekly
    setAttr(this._weeklyBox, 'aria-label', view.weekdaysLabel)
    if (isWeekly) {
      while (this._weekdayButtons.length < 7) {
        const btn = el('button', 'repeat-rule-weekday')
        btn.type = 'button'
        this._weekdayButtons.push(btn)
        this._weeklyBox.append(btn)
      }
      view.weekdays.forEach((wd, index) => {
        const btn = this._weekdayButtons[index]!
        setData(btn, 'rrWeekday', wd.code)
        if (btn.textContent !== wd.short) btn.textContent = wd.short
        btn.disabled = locked
        setAttr(btn, 'aria-label', wd.long)
        setAttr(btn, 'aria-pressed', String(wd.selected))
      })
    }

    // Monthly controls
    const isMonthly = view.frequency === 'MONTHLY'
    this._monthlyRow.hidden = !isMonthly
    if (isMonthly) {
      syncOptions(this._monthlyMode, view.monthlyModes)
      setAttr(this._monthlyMode, 'aria-label', view.monthlyModeLabel)
      this._monthlyMode.disabled = locked
      const byWeekday = view.spec.monthlyMode === 'weekday'
      show(this._monthDayField, !byWeekday, captions.dayOfMonth)
      show(this._ordinalField, byWeekday, captions.ordinal)
      show(this._monthlyWeekdayField, byWeekday, captions.weekday)
      show(this._monthlyModeField, true, captions.monthlyMode)
      if (!byWeekday) {
        syncOptions(this._monthDay, view.monthDays)
        setAttr(this._monthDay, 'aria-label', view.dayOfMonthLabel)
        this._monthDay.disabled = locked
      } else {
        syncOptions(this._ordinal, view.ordinals)
        setAttr(this._ordinal, 'aria-label', view.ordinalLabel)
        this._ordinal.disabled = locked
        syncOptions(this._monthlyWeekday, view.weekdays.map(wd => ({ value: wd.code, label: wd.long })))
        setAttr(this._monthlyWeekday, 'aria-label', view.weekdayLabel)
        this._monthlyWeekday.disabled = locked
      }
    }

    // Yearly controls
    const isYearly = view.frequency === 'YEARLY'
    this._yearlyRow.hidden = !isYearly
    if (isYearly) {
      show(this._yearMonthField, true, captions.month)
      show(this._yearDayField, true, captions.dayOfMonth)
      syncOptions(this._yearMonth, view.months)
      setAttr(this._yearMonth, 'aria-label', view.monthLabel)
      this._yearMonth.disabled = locked
      syncOptions(this._yearDay, view.monthDays)
      setAttr(this._yearDay, 'aria-label', view.dayOfMonthLabel)
      this._yearDay.disabled = locked
    }

    // End condition
    this._endRow.hidden = !view.editable
    show(this._endModeField, true, captions.ends)
    syncOptions(this._endMode, view.endModes)
    setAttr(this._endMode, 'aria-label', view.endsLabel)
    this._endMode.disabled = locked
    setAttr(this._until, 'aria-label', view.untilDateLabel)
    this._until.min = view.minUntil ?? ''
    this._until.max = view.maxUntil ?? ''
    this._until.disabled = disabled || !show(this._untilField, view.editable && view.spec.endMode === 'until', captions.untilDate)
    this._until.readOnly = !!options.readOnly
    setAttr(this._count, 'aria-label', view.occurrencesLabel)
    this._count.disabled = disabled || !show(this._countField, view.editable && view.spec.endMode === 'count', captions.occurrences)
    this._count.readOnly = !!options.readOnly

    this._previewBox.hidden = !view.editable
    this._summary.textContent = view.sentence
    this._summary.hidden = !view.sentence

    this._previewHeading.textContent = view.previewHeading
    this._previewEmpty.textContent = view.previewEmpty
    this._previewEmpty.hidden = view.preview.length > 0
    this._previewList.hidden = view.preview.length === 0
    this._previewList.replaceChildren(...view.preview.map(item => {
      const li = el('li', 'repeat-rule-preview-item')
      if (item.unavailable) li.dataset.unavailable = 'true'
      const time = document.createElement('time')
      time.dateTime = item.value
      time.textContent = item.text
      li.append(time)
      if (item.unavailable) {
        const badge = el('span', 'repeat-rule-preview-badge')
        badge.textContent = view.unavailableBadge
        li.append(badge)
      }
      return li
    }))

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = disabled
    this._proxy.disabled = disabled
    this._proxy.required = view.behavior === 'native' && !!options.required && !options.readOnly
    syncRepeatRule(this._root, view)
  }
}
