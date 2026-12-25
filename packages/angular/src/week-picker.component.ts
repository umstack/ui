import '@umstack/core/css/week-picker'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { cls, connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { DayOfWeek, SemanticColor, ValidationBehavior, WeekPickerLabels, WeekPickerOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { WeekPickerLabels }

let nextWeekPickerId = 0

@Component({
  selector: 'um-week-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('week-picker', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      [attr.data-color]="color() ?? 'primary'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) { <span class="week-picker-label">{{ label() }}</span> }
      <div class="week-picker-header">
        <button type="button" class="week-picker-nav" data-week-nav="-1" [attr.aria-label]="view().previousMonthLabel" [disabled]="view().previousDisabled">‹</button>
        <div class="week-picker-title" aria-live="polite" aria-atomic="true">{{ view().title }}</div>
        <button type="button" class="week-picker-nav" data-week-nav="1" [attr.aria-label]="view().nextMonthLabel" [disabled]="view().nextDisabled">›</button>
      </div>
      <table class="week-picker-grid" role="grid" [attr.aria-label]="view().title" [attr.aria-readonly]="readOnly() ? 'true' : null">
        <thead>
          <tr>
            <th scope="col" class="week-picker-week-col">{{ view().weekHeader }}</th>
            @for (wd of view().weekdays; track $index) {
              <th scope="col" [attr.abbr]="wd.long">{{ wd.short }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of view().rows; track $index) {
            <tr>
              <th scope="row" class="week-picker-week-col">
                <button
                  type="button"
                  class="week-picker-week-btn"
                  [attr.data-week-row]="row.week"
                  tabindex="-1"
                  [attr.aria-label]="row.weekLabel"
                  [disabled]="row.disabled"
                  [attr.aria-disabled]="row.disabled || row.unavailable ? 'true' : null"
                  [attr.data-selected]="row.selected ? 'true' : null"
                  [attr.data-unavailable]="row.unavailable ? 'true' : null"
                >{{ row.weekText }}</button>
              </th>
              @for (day of row.days; track day.date) {
                <td [attr.aria-selected]="day.selected ? 'true' : 'false'">
                  <button
                    type="button"
                    class="week-picker-day"
                    [attr.data-week-date]="day.date"
                    [attr.data-week]="day.week"
                    [attr.tabindex]="day.focused && !day.disabled ? 0 : -1"
                    [disabled]="day.disabled"
                    [attr.aria-disabled]="day.disabled || day.unavailable ? 'true' : null"
                    [attr.aria-label]="day.label"
                    [attr.aria-current]="day.today ? 'date' : null"
                    [attr.data-selected]="day.selected ? 'true' : null"
                    [attr.data-today]="day.today ? 'true' : null"
                    [attr.data-outside]="day.outside ? 'true' : null"
                    [attr.data-unavailable]="day.unavailable ? 'true' : null"
                  >{{ day.text }}</button>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
      @if (view().summary || view().canClear) {
        <div class="week-picker-footer">
          <span class="week-picker-summary">{{ view().summary }}</span>
          @if (view().canClear) {
            <button type="button" class="week-picker-clear" data-week-clear="">{{ view().clearLabel }}</button>
          }
        </div>
      }
      <div class="week-picker-helper">
        @if (description()) { <p [id]="id + '-description'" class="week-picker-description">{{ description() }}</p> }
        <p [id]="id + '-error'" class="week-picker-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="week-picker-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="week-picker-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input type="text" class="week-picker-proxy" tabindex="-1" aria-hidden="true" [value]="view().value" [disabled]="disabled() ?? false" [required]="view().behavior === 'native' && !!required() && !readOnly()" />
    </div>
  `,
})
export class UmWeekPicker {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly focusedValue = input<string | undefined>(undefined)
  readonly defaultFocusedValue = input<string | undefined>(undefined)
  readonly min = input<string | undefined>(undefined)
  readonly max = input<string | undefined>(undefined)
  readonly unavailableWeeks = input<readonly string[] | undefined>(undefined)
  readonly isWeekUnavailable = input<((week: string) => boolean) | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly fixedWeeks = input<boolean | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<Partial<WeekPickerLabels> | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly focusChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-week-picker-${++nextWeekPickerId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: WeekPickerState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: WeekPickerOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      focusedValue: this.focusedValue(),
      defaultFocusedValue: this.defaultFocusedValue(),
      min: this.min(),
      max: this.max(),
      unavailableWeeks: this.unavailableWeeks(),
      isWeekUnavailable: this.isWeekUnavailable(),
      locale: this.locale(),
      today: this.today(),
      firstDayOfWeek: this.firstDayOfWeek(),
      fixedWeeks: this.fixedWeeks(),
      clearable: this.clearable(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
      labels: this.labels(),
      i18n: this.i18n(),
    }
    this.state ??= new WeekPickerState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncWeekPicker(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectWeekPicker(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onFocusChange: date => this.focusChange.emit(date),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
