import '@umstack/core/css/unit-field'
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
import { cls, connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { InputVariant, UnitFieldLabels, UnitFieldOptions, UnitOption, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { UnitFieldLabels, UnitOption }

let nextUnitFieldId = 0

@Component({
  selector: 'um-unit-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('unit-field', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [for]="id + '-input'" class="unit-field-label">{{ label() }}</label>
      }
      <div class="unit-field-box">
        <input
          type="text"
          inputmode="decimal"
          [id]="id + '-input'"
          class="unit-field-input"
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
        @if (view().units.length > 0) {
          <select class="unit-field-select" [attr.aria-label]="view().unitSelectLabel" [disabled]="view().locked">
            @for (opt of view().units; track opt.value) {
              <option [value]="opt.value" [selected]="opt.value === view().unit">{{ opt.symbol }}</option>
            }
          </select>
        } @else if (view().symbol) {
          <span class="unit-field-symbol" aria-hidden="true">{{ view().symbol }}</span>
        }
      </div>
      <div class="unit-field-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="unit-field-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="unit-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      @if (view().units.length === 0 && view().unitName) {
        <span [id]="id + '-unit'" class="unit-field-note">{{ view().unitName }}</span>
      }
      <p class="unit-field-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="unit-field-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input type="hidden" class="unit-field-unit-value" [attr.name]="unitName() ?? null" [value]="view().unit" [disabled]="disabled() ?? false" />
    </div>
  `,
})
export class UmUnitField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly unit = input<string | undefined>(undefined)
  readonly defaultUnit = input<string | undefined>(undefined)
  readonly unitSymbol = input<string | undefined>(undefined)
  readonly unitLabel = input<string | undefined>(undefined)
  readonly units = input<readonly UnitOption[] | undefined>(undefined)
  readonly min = input<number | string | undefined>(undefined)
  readonly max = input<number | string | undefined>(undefined)
  readonly step = input<number | string | undefined>(undefined)
  readonly allowNegative = input<boolean | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly labels = input<Partial<UnitFieldLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly unitName = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly unitChange = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-unit-field-${++nextUnitFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: UnitFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: UnitFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      unit: this.unit(),
      defaultUnit: this.defaultUnit(),
      unitSymbol: this.unitSymbol(),
      unitLabel: this.unitLabel(),
      units: this.units(),
      min: this.min(),
      max: this.max(),
      step: this.step(),
      allowNegative: this.allowNegative(),
      locale: this.locale(),
      labels: this.labels(),
      i18n: this.i18n(),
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
    this.state ??= new UnitFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncUnitField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectUnitField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onUnitChange: unit => this.unitChange.emit(unit),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
