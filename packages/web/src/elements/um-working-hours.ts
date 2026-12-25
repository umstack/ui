import '@umstack/core/css/working-hours'
import {
  accessibilityAttributes,
  connectWorkingHours,
  parseWorkingHoursJson,
  syncWorkingHours,
  WorkingHoursState,
} from '@umstack/core'
import type {
  DayOfWeek,
  ValidationBehavior,
  WorkingHoursDayView,
  WorkingHoursLabels,
  WorkingHoursOptions,
  WorkingHoursSchedule,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'

export type { WorkingHoursLabels, WorkingHoursSchedule }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** Seven-day working-hours editor with breaks, closed days, copy to other days, overnight shifts, and overlap validation. */
export class UmWorkingHours extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'locale', 'first-day-of-week',
    'allow-overnight', 'max-shifts-per-day', 'name', 'label', 'description', 'error-message',
    'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-working-hours-${++UmWorkingHours._counter}`
  private _state: WorkingHoursState | undefined
  private _defaultSchedule: WorkingHoursSchedule | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<WorkingHoursLabels> | undefined

  private readonly _root = el('div', 'working-hours')
  private readonly _label = el('span', 'working-hours-label')
  private readonly _days = el('div', 'working-hours-days')
  private readonly _helper = el('div', 'working-hours-helper')
  private readonly _desc = el('p', 'working-hours-description')
  private readonly _error = el('p', 'working-hours-error')
  private readonly _status = el('p', 'working-hours-status')
  private readonly _hidden = el('input', 'working-hours-value')
  private readonly _proxy = el('input', 'working-hours-proxy')

  connectedCallback() {
    if (!this._state) {
      this._defaultSchedule ??= parseWorkingHoursJson(this.getAttribute('value') ?? this.getAttribute('default-value'))
      this._state = new WorkingHoursState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectWorkingHours(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') {
      const parsed = parseWorkingHoursJson(next)
      if (parsed) this._state.setValue(parsed)
    }
    this._render()
  }

  get value(): WorkingHoursSchedule { return this._state?.schedule ?? this._defaultSchedule! }
  set value(schedule: WorkingHoursSchedule) {
    this._defaultSchedule = schedule
    this._state?.setValue(schedule)
    this._render()
  }

  get defaultValue(): WorkingHoursSchedule | undefined { return this._defaultSchedule }
  set defaultValue(schedule: WorkingHoursSchedule | undefined) {
    this._defaultSchedule = schedule
    if (this._state && schedule) this._state.setValue(schedule)
    this._render()
  }

  get labels(): Partial<WorkingHoursLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<WorkingHoursLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._proxy.checkValidity() }
  reportValidity() { return this._proxy.reportValidity() }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): WorkingHoursOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const maxShifts = attr('max-shifts-per-day')
    return {
      defaultValue: parseWorkingHoursJson(this.getAttribute('default-value')) ?? this._defaultSchedule,
      locale: attr('locale'),
      firstDayOfWeek: attr('first-day-of-week') as DayOfWeek | undefined,
      allowOvernight: this.getAttribute('allow-overnight') !== 'false',
      maxShiftsPerDay: maxShifts ? Number(maxShifts) : undefined,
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
    }
  }

  private _build() {
    this._root.setAttribute('role', 'group')
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._desc, this._error)
    this._status.setAttribute('role', 'status')
    this._hidden.type = 'hidden'
    this._proxy.type = 'text'
    this._proxy.tabIndex = -1
    this._proxy.setAttribute('aria-hidden', 'true')
    this._root.append(this._label, this._days, this._helper, this._status, this._hidden, this._proxy)
    this.replaceChildren(this._root)
  }

  private _renderDay(dayView: WorkingHoursDayView, locked: boolean, disabled: boolean, readOnly: boolean, labels: {
    copyAll: string; copyWeekdays: string; copyWeekend: string; copyApply: string; copyCancel: string; closedText: string; addBreakText: string; copyText: string
  }) {
    const card = el('div', 'working-hours-day')
    card.dataset.day = dayView.day
    if (dayView.error) card.dataset.invalid = 'true'

    const head = el('div', 'working-hours-day-head')
    const name = el('span', 'working-hours-day-name')
    name.textContent = dayView.label

    const closedWrap = el('label', 'working-hours-closed-toggle')
    const closedBox = document.createElement('input')
    closedBox.type = 'checkbox'
    closedBox.checked = dayView.closed
    closedBox.disabled = locked
    closedBox.dataset.whClosed = dayView.day
    closedBox.setAttribute('aria-label', dayView.closedLabel)
    const closedText = document.createElement('span')
    closedText.textContent = labels.closedText
    closedWrap.append(closedBox, closedText)

    const actions = el('div', 'working-hours-actions')
    if (dayView.canAddBreak) {
      const addBtn = el('button', 'working-hours-btn')
      addBtn.type = 'button'
      addBtn.dataset.whAddBreak = dayView.day
      addBtn.setAttribute('aria-label', dayView.addBreakLabel)
      addBtn.textContent = labels.addBreakText
      actions.append(addBtn)
    }
    if (!locked) {
      const copyBtn = el('button', 'working-hours-btn')
      copyBtn.type = 'button'
      copyBtn.dataset.whCopyOpen = dayView.day
      copyBtn.setAttribute('aria-label', dayView.copyLabel)
      copyBtn.setAttribute('aria-expanded', String(dayView.copyOpen))
      copyBtn.textContent = labels.copyText
      actions.append(copyBtn)
    }
    head.append(name, closedWrap, actions)
    card.append(head)

    if (!dayView.closed) {
      const shifts = el('div', 'working-hours-shifts')
      for (const shift of dayView.shifts) {
        const row = el('div', 'working-hours-shift-row')
        const start = el('input', 'working-hours-time')
        start.type = 'time'
        start.value = shift.start
        start.disabled = disabled
        start.readOnly = readOnly
        start.dataset.whTime = 'start'
        start.dataset.whDay = dayView.day
        start.dataset.whShift = String(shift.index)
        start.setAttribute('aria-label', shift.startLabel)
        if (shift.error) start.setAttribute('aria-invalid', 'true')

        const dash = el('span', 'working-hours-dash')
        dash.setAttribute('aria-hidden', 'true')
        dash.textContent = '–'

        const end = el('input', 'working-hours-time')
        end.type = 'time'
        end.value = shift.end
        end.disabled = disabled
        end.readOnly = readOnly
        end.dataset.whTime = 'end'
        end.dataset.whDay = dayView.day
        end.dataset.whShift = String(shift.index)
        end.setAttribute('aria-label', shift.endLabel)
        if (shift.error) end.setAttribute('aria-invalid', 'true')

        row.append(start, dash, end)
        if (shift.overnight) {
          const badge = el('span', 'working-hours-badge')
          badge.dataset.overnight = 'true'
          badge.textContent = shift.overnightBadge
          row.append(badge)
        }
        if (shift.canRemove) {
          const rm = el('button', 'working-hours-btn')
          rm.type = 'button'
          rm.dataset.whDay = dayView.day
          rm.dataset.whRemoveShift = String(shift.index)
          rm.setAttribute('aria-label', shift.removeLabel)
          rm.textContent = '×'
          row.append(rm)
        }
        shifts.append(row)
        if (shift.breakAfter) {
          const brk = el('div', 'working-hours-break')
          brk.textContent = shift.breakAfter
          shifts.append(brk)
        }
      }
      card.append(shifts)
    }

    if (dayView.copyOpen) {
      const panel = el('div', 'working-hours-copy-panel')
      const title = el('p', 'working-hours-copy-title')
      title.textContent = dayView.copyHeading
      const presets = el('div', 'working-hours-copy-presets')
      for (const [preset, text] of [
        ['weekdays', labels.copyWeekdays],
        ['weekend', labels.copyWeekend],
        ['all', labels.copyAll],
      ] as const) {
        const btn = el('button', 'working-hours-btn')
        btn.type = 'button'
        btn.dataset.whCopyPreset = preset
        btn.textContent = text
        presets.append(btn)
      }
      const targets = el('div', 'working-hours-copy-targets')
      for (const target of dayView.copyTargets) {
        const option = el('label', 'working-hours-copy-option')
        const box = document.createElement('input')
        box.type = 'checkbox'
        box.checked = target.checked
        box.dataset.whCopyTarget = target.day
        const span = document.createElement('span')
        span.textContent = target.shortLabel
        option.append(box, span)
        targets.append(option)
      }
      const footer = el('div', 'working-hours-copy-footer')
      const apply = el('button', 'working-hours-btn')
      apply.type = 'button'
      apply.dataset.whCopyPreset = 'apply'
      apply.textContent = labels.copyApply
      const cancel = el('button', 'working-hours-btn')
      cancel.type = 'button'
      cancel.dataset.whCopyPreset = 'cancel'
      cancel.textContent = labels.copyCancel
      footer.append(apply, cancel)
      panel.append(title, presets, targets, footer)
      card.append(panel)
    }

    if (dayView.error) {
      const err = el('p', 'working-hours-day-error')
      err.textContent = dayView.error
      card.append(err)
    }

    return card
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const readOnly = !!options.readOnly

    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._root, 'aria-disabled', disabled ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    const activeSelector = this._captureFocusSelector()
    const uiLabels = {
      copyAll: view.copyAllLabel,
      copyWeekdays: view.copyWeekdaysLabel,
      copyWeekend: view.copyWeekendLabel,
      copyApply: view.copyApplyLabel,
      copyCancel: view.copyCancelLabel,
      closedText: this._labelOverrides?.closed ?? 'Closed',
      addBreakText: this._labelOverrides?.addBreak ?? 'Add break',
      copyText: this._labelOverrides?.copy ?? 'Copy to other days',
    }
    this._days.replaceChildren(...view.days.map(day => this._renderDay(day, view.locked, disabled, readOnly, uiLabels)))
    if (activeSelector) this._root.querySelector<HTMLElement>(activeSelector)?.focus()

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = disabled
    this._proxy.disabled = disabled
    syncWorkingHours(this._root, view)
  }

  private _captureFocusSelector(): string | undefined {
    const active = document.activeElement
    if (!(active instanceof HTMLElement) || !this._days.contains(active)) return
    if (active.dataset.whTime && active.dataset.whDay && active.dataset.whShift) {
      return `input[data-wh-time="${active.dataset.whTime}"][data-wh-day="${active.dataset.whDay}"][data-wh-shift="${active.dataset.whShift}"]`
    }
    if (active.dataset.whClosed) return `input[data-wh-closed="${active.dataset.whClosed}"]`
    if (active.dataset.whCopyTarget) return `input[data-wh-copy-target="${active.dataset.whCopyTarget}"]`
    return
  }
}
