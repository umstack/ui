import '@umstack/core/css/number-input'
import '@umstack/core/css/money-field'
import { NgTemplateOutlet } from '@angular/common'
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
import { cls, connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type {
  InputVariant,
  LabelPlacement,
  MoneyFieldLabels,
  MoneyFieldOptions,
  Radius,
  SemanticColor,
  Size,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { MoneyFieldLabels }

let nextMoneyFieldId = 0

@Component({
  selector: 'um-money-field',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #fieldLabel>
      <label [for]="id + '-input'" class="number-input-label">{{ label() }}</label>
    </ng-template>
    <ng-template #symbol>
      <span class="money-field-symbol" aria-hidden="true">{{ view().symbol }}</span>
    </ng-template>
    <div
      #rootEl
      [class]="cls('number-input-wrapper', 'money-field', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-color]="color() ?? 'default'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-label-placement]="labelPlacement() ?? 'outside'"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label() && labelPlacement() !== 'inside') { <ng-container [ngTemplateOutlet]="fieldLabel" /> }
      <div class="number-input-field-wrapper">
        @if (label() && labelPlacement() === 'inside') { <ng-container [ngTemplateOutlet]="fieldLabel" /> }
        <div class="number-input-inner-wrapper">
          @if (!view().currencies.length && view().symbolPosition === 'start') { <ng-container [ngTemplateOutlet]="symbol" /> }
          <input
            type="text"
            inputmode="decimal"
            [id]="id + '-input'"
            class="number-input money-field-input"
            autocomplete="off"
            [value]="view().text"
            [attr.placeholder]="placeholder() ?? null"
            [disabled]="disabled() ?? false"
            [readOnly]="readOnly() ?? false"
            [required]="view().behavior === 'native' && !!required()"
            [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
            [attr.aria-label]="view().inputLabel ?? null"
            [attr.aria-labelledby]="ariaLabelledby() ?? null"
            [attr.aria-describedby]="view().describedBy ?? null"
            [attr.aria-invalid]="view().error ? 'true' : null"
          />
          @if (!view().currencies.length && view().symbolPosition === 'end') { <ng-container [ngTemplateOutlet]="symbol" /> }
          @if (view().currencies.length) {
            <select class="money-field-select" [attr.aria-label]="view().currencyLabel" [disabled]="view().locked">
              @for (option of view().currencies; track option.value) {
                <option [value]="option.value" [selected]="option.value === view().currency">{{ option.text }}</option>
              }
            </select>
          }
          @if (!hideStepper() && !readOnly()) {
            <div class="number-input-stepper-wrapper">
              <button type="button" class="number-input-stepper" data-money-step="1" [attr.aria-label]="view().increaseLabel" [disabled]="disabled() ?? false">
                <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M6 14l6-6 6 6" />
                </svg>
              </button>
              <button type="button" class="number-input-stepper" data-money-step="-1" [attr.aria-label]="view().decreaseLabel" [disabled]="disabled() ?? false">
                <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M6 10l6 6 6-6" />
                </svg>
              </button>
            </div>
          }
        </div>
      </div>
      <div class="money-field-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="money-field-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="money-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      @if (!view().currencies.length) {
        <span [id]="id + '-currency'" class="money-field-note">{{ view().currencyName }}</span>
      }
      <p class="money-field-note money-field-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="money-field-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input
        type="hidden"
        class="money-field-currency-value"
        [attr.name]="currencyName() ?? null"
        [value]="view().currency"
        [disabled]="disabled() ?? false"
      />
    </div>
  `,
})
export class UmMoneyField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly currency = input<string | undefined>(undefined)
  readonly defaultCurrency = input<string | undefined>(undefined)
  readonly currencies = input<readonly string[] | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly min = input<string | undefined>(undefined)
  readonly max = input<string | undefined>(undefined)
  readonly step = input<string | undefined>(undefined)
  readonly allowNegative = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<MoneyFieldLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  /** Form field that receives the amount, such as `1234.50`. */
  readonly name = input<string | undefined>(undefined)
  /** Form field that receives the currency code. */
  readonly currencyName = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly labelPlacement = input<LabelPlacement | undefined>(undefined)
  readonly hideStepper = input<boolean | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  /** Emits an exact decimal string, or an empty string while there is no readable amount. */
  readonly valueChange = output<string>()
  readonly currencyChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-money-field-${++nextMoneyFieldId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: MoneyFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: MoneyFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      currency: this.currency(),
      defaultCurrency: this.defaultCurrency(),
      currencies: this.currencies(),
      locale: this.locale() ?? this.i18n().locale,
      i18n: this.i18n(),
      min: this.min(),
      max: this.max(),
      step: this.step(),
      allowNegative: this.allowNegative(),
      labels: this.labels(),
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
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new MoneyFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncMoneyField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectMoneyField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onCurrencyChange: currency => this.currencyChange.emit(currency),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
