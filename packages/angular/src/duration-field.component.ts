import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'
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
import { cls, connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
import type { DurationFieldLabels, DurationFieldOptions, InputVariant, LabelPlacement, Radius, SemanticColor, Size, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { DurationFieldLabels }

let nextDurationFieldId = 0

@Component({
  selector: 'um-duration-field',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #fieldLabel>
      <label [for]="id + '-hours'" class="number-input-label">{{ label() }}</label>
    </ng-template>
    <div
      #rootEl
      [class]="cls('number-input-wrapper', 'duration-field', class())"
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
          <div class="duration-field-segments" role="group" [attr.aria-label]="view().groupLabel ?? null" [attr.aria-labelledby]="ariaLabelledby() ?? null">
            <input
              [id]="id + '-hours'"
              type="text"
              inputmode="numeric"
              role="spinbutton"
              class="duration-field-part"
              data-duration-part="hours"
              autocomplete="off"
              placeholder="0"
              [value]="view().hoursText"
              [disabled]="disabled() ?? false"
              [readOnly]="readOnly() ?? false"
              [attr.aria-label]="view().hoursLabel"
              [attr.aria-describedby]="view().describedBy ?? null"
              [attr.aria-invalid]="view().error ? 'true' : null"
              [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
              aria-valuemin="0"
              [attr.aria-valuenow]="view().minutes !== null ? view().hoursValue : null"
            />
            <span class="duration-field-unit" aria-hidden="true">{{ view().hoursUnit }}</span>
            <input
              [id]="id + '-minutes'"
              type="text"
              inputmode="numeric"
              role="spinbutton"
              class="duration-field-part"
              data-duration-part="minutes"
              autocomplete="off"
              placeholder="00"
              [value]="view().minutesPartText"
              [disabled]="disabled() ?? false"
              [readOnly]="readOnly() ?? false"
              [attr.aria-label]="view().minutesLabel"
              [attr.aria-describedby]="view().describedBy ?? null"
              [attr.aria-invalid]="view().error ? 'true' : null"
              [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
              aria-valuemin="0"
              aria-valuemax="59"
              [attr.aria-valuenow]="view().minutes !== null ? view().minutesValue : null"
            />
            <span class="duration-field-unit" aria-hidden="true">{{ view().minutesUnit }}</span>
          </div>
          @if (view().canClear) {
            <button type="button" class="duration-field-clear" data-duration-clear="" [attr.aria-label]="view().clearLabel">×</button>
          }
          @if (!hideStepper() && !readOnly()) {
            <div class="number-input-stepper-wrapper">
              <button type="button" class="number-input-stepper" data-duration-step="1" [attr.aria-label]="view().increaseLabel" [disabled]="disabled() ?? false">
                <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6" /></svg>
              </button>
              <button type="button" class="number-input-stepper" data-duration-step="-1" [attr.aria-label]="view().decreaseLabel" [disabled]="disabled() ?? false">
                <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l6 6 6-6" /></svg>
              </button>
            </div>
          }
        </div>
      </div>
      <div class="duration-field-helper">
        @if (description()) { <p [id]="id + '-description'" class="duration-field-description">{{ description() }}</p> }
        <p [id]="id + '-error'" class="duration-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="duration-field-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="duration-field-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input type="hidden" class="duration-field-minutes-value" [attr.name]="minutesName() ?? null" [value]="view().minutesText" [disabled]="disabled() ?? false" />
      <input type="text" class="duration-field-proxy" tabindex="-1" aria-hidden="true" [value]="view().value" [disabled]="disabled() ?? false" [required]="view().behavior === 'native' && !!required() && !readOnly()" />
    </div>
  `,
})
export class UmDurationField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly minutes = input<number | null | undefined>(undefined)
  readonly defaultMinutes = input<number | null | undefined>(undefined)
  readonly min = input<string | number | undefined>(undefined)
  readonly max = input<string | number | undefined>(undefined)
  readonly step = input<number | undefined>(undefined)
  readonly allowZero = input<boolean | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly minutesName = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<Partial<DurationFieldLabels> | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly labelPlacement = input<LabelPlacement | undefined>(undefined)
  readonly hideStepper = input<boolean | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly minutesChange = output<number | null>()

  protected readonly cls = cls
  protected readonly id = `um-duration-field-${++nextDurationFieldId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: DurationFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: DurationFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      minutes: this.minutes(),
      defaultMinutes: this.defaultMinutes(),
      min: this.min(),
      max: this.max(),
      step: this.step(),
      allowZero: this.allowZero(),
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
    this.state ??= new DurationFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncDurationField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectDurationField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onMinutesChange: minutes => this.minutesChange.emit(minutes),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
