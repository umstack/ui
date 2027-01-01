import '@umstack/core/css/date-picker'
import {
  Component,
  input,
  model,
  type OutputRef,
  signal,
  computed,
  viewChild,
  afterNextRender,
  DestroyRef,
  ElementRef,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'

import {
  addDatePickerMonths,
  connectDatePickerField,
  datePickerKeyAction,
  formatDatePickerValue,
  getDatePickerDays,
  getDatePickerMonthTitle,
  getDatePickerWeekdayLabels,
  getMonthStart,
  parseDatePickerValue,
} from '@umstack/core'
import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement } from '@umstack/core'
import { injectI18n } from './i18n.js'

let datePickerCounter = 0

@Component({
  selector: 'um-date-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #wrapperEl
      class="date-picker-wrapper"
      [attr.data-variant]="variant()"
      [attr.data-color]="color()"
      [attr.data-size]="size()"
      [attr.data-radius]="radius()"
      [attr.data-label-placement]="labelPlacement()"
      [attr.data-open]="isOpen() ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="error() ? 'true' : null"
      [attr.data-has-value]="value() ? 'true' : null"
      [attr.data-full-width]="fullWidth() ? 'true' : null"
      (focusout)="handleFocusOut($event)"
      (keydown)="handleKeydown($event)"
    >
      @if (label() && labelPlacement() !== 'inside') {
        <label class="date-picker-label" [for]="inputId">{{ label() }}</label>
      }
      <div class="date-picker-main-wrapper">
        <div class="date-picker-field-wrapper" [style]="'anchor-name: ' + anchorName">
          @if (label() && labelPlacement() === 'inside') {
            <label class="date-picker-label" [for]="inputId">{{ label() }}</label>
          }
          <div class="date-picker-field">
            <input type="hidden" [name]="name()" [value]="value()" />
            <input
              #inputEl
              [id]="inputId"
              class="date-picker-input"
              type="text"
              [value]="value()"
              [placeholder]="placeholder() ?? i18n().t('date.placeholderIso', 'YYYY-MM-DD')"
              [disabled]="disabled()"
              readonly
              [required]="required()"
              autocomplete="off"
              [attr.aria-describedby]="(error() || description()) ? helperId : null"
              [attr.aria-invalid]="error() ? true : null"
              (click)="toggleOpen()"
            />
            @if (clearable() && !disabled()) {
              <span data-slot="clearButton">
                <button
                  type="button"
                  class="date-picker-clear-btn"
                  [attr.aria-label]="i18n().t('date.clear', 'Clear date')"
                  tabindex="-1"
                  (mousedown)="$event.preventDefault(); $event.stopPropagation()"
                  (click)="$event.stopPropagation(); clearDate()"
                >
                  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </span>
            }
            <button
              type="button"
              class="date-picker-selector-button"
              [attr.aria-label]="i18n().t('date.openCalendar', 'Open calendar')"
              [attr.aria-controls]="popoverId"
              [attr.aria-expanded]="isOpen() ? 'true' : 'false'"
              aria-haspopup="dialog"
              tabindex="-1"
              [disabled]="disabled()"
              (click)="toggleOpen()"
            >
              <svg aria-hidden="true" class="date-picker-selector-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </button>
          </div>
        </div>
        @if (required()) {
          <input type="text" class="date-picker-proxy" tabindex="-1" aria-hidden="true" autocomplete="off" [value]="value()" [disabled]="disabled()" required />
        }

        <div
          #popoverEl
          [id]="popoverId"
          class="date-picker-popover"
          popover="manual"
          role="dialog"
          [attr.dir]="i18n().hasProvider ? i18n().direction : null"
          [attr.aria-label]="label() ? i18n().t('date.calendarWithLabel', '{label} calendar', { label: label()! }) : i18n().t('calendar.label', 'Calendar')"
          [style]="'position-anchor: ' + anchorName"
        >
          <div class="date-picker-calendar">
            <div class="date-picker-calendar-content">
              <div class="date-picker-calendar-header">
                <div class="date-picker-calendar-title">{{ monthTitle() }}</div>
                <div class="date-picker-calendar-nav">
                  <button type="button" class="date-picker-calendar-nav-button" [attr.aria-label]="i18n().t('calendar.previousMonth', 'Previous month')" (click)="prevMonth()">&#8249;</button>
                  <button type="button" class="date-picker-calendar-nav-button" [attr.aria-label]="i18n().t('calendar.nextMonth', 'Next month')" (click)="nextMonth()">&#8250;</button>
                </div>
              </div>
              <div class="date-picker-calendar-grid">
                @for (wd of weekdays(); track $index) {
                  <div class="date-picker-calendar-weekday">{{ wd }}</div>
                }
                @for (day of calendarDays(); track day.key) {
                  <button
                    type="button"
                    class="date-picker-calendar-day"
                    [attr.data-selected]="day.selected ? 'true' : null"
                    [attr.data-today]="day.today ? 'true' : null"
                    [attr.data-outside]="day.outside ? 'true' : null"
                    [attr.data-disabled]="day.disabled ? 'true' : null"
                    [disabled]="day.disabled || disabled()"
                    [attr.aria-label]="day.key"
                    (click)="selectDate(day.date)"
                  >
                    {{ day.label }}
                  </button>
                }
              </div>
            </div>
          </div>
        </div>

        @if (required() || error() || description()) {
          <div class="date-picker-helper" [id]="helperId">
            @if (required() || error()) {
              <span class="date-picker-error" aria-live="polite" [hidden]="!error()">{{ error() }}</span>
            }
            @if (!error() && description()) {
              <span class="date-picker-description">{{ description() }}</span>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class UmDatePicker {
  variant = input<InputVariant>()
  color = input<SemanticColor>()
  size = input<Size>()
  radius = input<Radius>()
  labelPlacement = input<LabelPlacement>('outside')
  name = input<string>()
  label = input<string>()
  placeholder = input<string | undefined>(undefined)
  description = input<string>()
  errorMessage = input<string>()
  value = model<string>('')
  defaultValue = input<string>()
  locale = input<string | undefined>(undefined)
  min = input<string>()
  max = input<string>()
  disabled = input(false)
  required = input(false)
  clearable = input(false)
  fullWidth = input(false)

  readonly valueChange: OutputRef<string> = this.value

  private wrapperElRef = viewChild<ElementRef<HTMLElement>>('wrapperEl')
  private popoverElRef = viewChild<ElementRef<HTMLElement>>('popoverEl')
  private inputElRef = viewChild<ElementRef<HTMLInputElement>>('inputEl')

  isOpen = signal(false)
  displayedMonth = signal(getMonthStart(new Date()))

  readonly inputId: string
  readonly helperId: string
  readonly popoverId: string
  readonly anchorName: string

  protected readonly i18n = injectI18n()
  protected readonly resolvedLocale = computed(() => this.locale() ?? this.i18n().locale)

  private readonly showRequired = signal(false)
  protected readonly error = computed(() => this.errorMessage()
    || (this.showRequired() && this.required() && !this.disabled() && !this.value() ? this.i18n().t('date.required', 'Please select a date.') : ''))

  selectedDate = computed(() => parseDatePickerValue(this.value()))
  minDate = computed(() => parseDatePickerValue(this.min()))
  maxDate = computed(() => parseDatePickerValue(this.max()))
  monthTitle = computed(() => getDatePickerMonthTitle(this.displayedMonth(), this.resolvedLocale()))
  weekdays = computed(() => this.isOpen() ? getDatePickerWeekdayLabels(this.resolvedLocale()) : [])
  calendarDays = computed(() =>
    this.isOpen() ? getDatePickerDays(this.displayedMonth(), this.selectedDate(), this.minDate(), this.maxDate(), this.resolvedLocale()) : []
  )

  constructor() {
    const destroyRef = inject(DestroyRef)
    const count = datePickerCounter++
    this.inputId = `um-date-picker-input-${count}`
    this.helperId = `um-date-picker-helper-${count}`
    this.popoverId = `um-date-picker-popover-${count}`
    this.anchorName = `--date-picker-anchor-${count}`

    afterNextRender(() => {
      const dv = this.defaultValue()
      if (dv && !this.value()) {
        this.value.set(dv)
        const p = parseDatePickerValue(dv)
        if (p) this.displayedMonth.set(getMonthStart(p))
      }
      const wrapper = this.wrapperElRef()?.nativeElement
      if (!wrapper) return
      const startValue = this.value()
      destroyRef.onDestroy(connectDatePickerField(wrapper, {
        invalid: () => this.showRequired.set(true),
        reset: () => {
          this.showRequired.set(false)
          this.value.set(startValue)
          return startValue
        },
      }))
    })
  }

  toggleOpen() {
    if (this.disabled()) return
    if (this.isOpen()) {
      this.isOpen.set(false)
      this.syncPopover(false)
    } else {
      const p = parseDatePickerValue(this.value())
      this.displayedMonth.set(getMonthStart(p ?? new Date()))
      this.isOpen.set(true)
      this.syncPopover(true)
    }
  }

  handleKeydown(event: KeyboardEvent) {
    const action = datePickerKeyAction(event, this.isOpen())
    if (action) this.toggleOpen()
    if (action === 'close') this.inputElRef()?.nativeElement?.focus({ preventScroll: true })
  }

  selectDate(date: Date) {
    const val = formatDatePickerValue(date)
    this.displayedMonth.set(getMonthStart(date))
    this.isOpen.set(false)
    this.syncPopover(false)
    this.inputElRef()?.nativeElement?.focus({ preventScroll: true })
    this.value.set(val)
  }

  clearDate() {
    this.isOpen.set(false)
    this.syncPopover(false)
    this.value.set('')
  }

  handleFocusOut(e: FocusEvent) {
    const wrapper = (e.currentTarget as HTMLElement)
    requestAnimationFrame(() => {
      if (!wrapper.contains(document.activeElement)) {
        this.isOpen.set(false)
        this.syncPopover(false)
      }
    })
  }

  prevMonth() {
    this.displayedMonth.set(addDatePickerMonths(this.displayedMonth(), -1))
  }

  nextMonth() {
    this.displayedMonth.set(addDatePickerMonths(this.displayedMonth(), 1))
  }

  private syncPopover(show: boolean) {
    const el = this.popoverElRef()?.nativeElement
    if (!el) return
    try {
      if (show && !el.matches(':popover-open')) el.showPopover()
      else if (!show && el.matches(':popover-open')) el.hidePopover()
    } catch {}
  }
}
