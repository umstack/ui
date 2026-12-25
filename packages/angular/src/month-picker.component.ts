import '@umstack/core/css/month-picker'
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
import { cls, connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { MonthPickerLabels, MonthPickerOptions, SemanticColor, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { MonthPickerLabels }

let nextMonthPickerId = 0

@Component({
  selector: 'um-month-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('month-picker', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      [attr.data-color]="color() ?? 'primary'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) { <span class="month-picker-label">{{ label() }}</span> }
      <div class="month-picker-header">
        <button type="button" class="month-picker-nav" data-month-nav="-1" [attr.aria-label]="view().previousYearLabel" [disabled]="view().previousDisabled">‹</button>
        <input type="number" class="month-picker-year" [attr.aria-label]="view().yearLabel" [min]="view().minYear" [max]="view().maxYear" [value]="view().year" [disabled]="disabled() ?? false" />
        <button type="button" class="month-picker-nav" data-month-nav="1" [attr.aria-label]="view().nextYearLabel" [disabled]="view().nextDisabled">›</button>
      </div>
      <table class="month-picker-grid" role="grid" [attr.aria-label]="view().gridLabel" [attr.aria-readonly]="readOnly() ? 'true' : null">
        <tbody>
          @for (row of view().rows; track $index) {
            <tr>
              @for (cell of row; track cell.value) {
                <td [attr.aria-selected]="cell.selected ? 'true' : 'false'">
                  <button
                    type="button"
                    class="month-picker-cell"
                    [attr.data-month]="cell.value"
                    [attr.tabindex]="cell.focused && !cell.disabled ? 0 : -1"
                    [disabled]="cell.disabled"
                    [attr.aria-disabled]="cell.disabled || cell.unavailable ? 'true' : null"
                    [attr.aria-label]="cell.label"
                    [attr.aria-current]="cell.current ? 'date' : null"
                    [attr.data-selected]="cell.selected ? 'true' : null"
                    [attr.data-current]="cell.current ? 'true' : null"
                    [attr.data-unavailable]="cell.unavailable ? 'true' : null"
                  >{{ cell.text }}</button>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
      @if (view().canClear) {
        <div class="month-picker-footer">
          <button type="button" class="month-picker-clear" data-month-clear="">{{ view().clearLabel }}</button>
        </div>
      }
      <div class="month-picker-helper">
        @if (description()) { <p [id]="id + '-description'" class="month-picker-description">{{ description() }}</p> }
        <p [id]="id + '-error'" class="month-picker-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="month-picker-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="month-picker-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input type="text" class="month-picker-proxy" tabindex="-1" aria-hidden="true" [value]="view().value" [disabled]="disabled() ?? false" [required]="view().behavior === 'native' && !!required() && !readOnly()" />
    </div>
  `,
})
export class UmMonthPicker {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly focusedValue = input<string | undefined>(undefined)
  readonly defaultFocusedValue = input<string | undefined>(undefined)
  readonly min = input<string | undefined>(undefined)
  readonly max = input<string | undefined>(undefined)
  readonly unavailableMonths = input<readonly string[] | undefined>(undefined)
  readonly isMonthUnavailable = input<((value: string) => boolean) | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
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
  readonly labels = input<Partial<MonthPickerLabels> | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly focusChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-month-picker-${++nextMonthPickerId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: MonthPickerState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: MonthPickerOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      focusedValue: this.focusedValue(),
      defaultFocusedValue: this.defaultFocusedValue(),
      min: this.min(),
      max: this.max(),
      unavailableMonths: this.unavailableMonths(),
      isMonthUnavailable: this.isMonthUnavailable(),
      locale: this.locale(),
      today: this.today(),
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
    this.state ??= new MonthPickerState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncMonthPicker(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectMonthPicker(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onFocusChange: value => this.focusChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
