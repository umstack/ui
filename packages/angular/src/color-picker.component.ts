import '@umstack/core/css/color-picker'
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
import { cls, ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type {
  ColorPickerLabels,
  ColorPickerOptions,
  ColorSwatch,
  InputVariant,
  Radius,
  Size,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ColorPickerLabels, ColorSwatch }

let nextColorPickerId = 0

@Component({
  selector: 'um-color-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('color-picker', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-input'" class="color-picker-label">{{ label() }}</label>
      }
      <div class="color-picker-field">
        <span
          class="color-picker-well"
          [attr.data-empty]="view().paint ? null : 'true'"
          [style.--color-picker-value]="view().paint ?? null"
        >
          <input
            type="color"
            class="color-picker-native"
            [attr.aria-label]="view().nativeLabel"
            [value]="view().nativeValue"
            [disabled]="view().locked"
          />
        </span>
        <input
          type="text"
          [id]="id + '-input'"
          class="color-picker-input"
          dir="ltr"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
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
      </div>
      @if (alpha()) {
        <label class="color-picker-opacity" [style.--color-picker-opaque]="view().paint ? view().nativeValue : null">
          <span>{{ view().labels.opacity }}</span>
          <input
            type="range"
            class="color-picker-range"
            min="0"
            max="100"
            [value]="view().opacity"
            [disabled]="view().opacityLocked"
            [attr.aria-valuetext]="view().opacityText"
          />
          <span class="color-picker-opacity-value" aria-hidden="true">{{ view().opacityText }}</span>
        </label>
      }
      @if (view().swatches.length) {
        <div class="color-picker-swatches" role="group" [attr.aria-label]="view().labels.swatches">
          @for (swatch of view().swatches; track swatch.value) {
            <button
              type="button"
              class="color-picker-swatch"
              [attr.data-color-value]="swatch.value"
              [style.--color-picker-value]="swatch.value"
              [attr.aria-label]="swatch.label"
              [attr.aria-pressed]="swatch.selected"
              [disabled]="view().locked"
            ></button>
          }
        </div>
      }
      <input
        type="hidden"
        class="color-picker-value"
        [attr.name]="name() ?? null"
        [value]="view().value"
        [disabled]="disabled() ?? false"
      />
      @if (description()) {
        <p [id]="id + '-description'" class="color-picker-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="color-picker-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="color-picker-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmColorPicker {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly alpha = input<boolean | undefined>(undefined)
  readonly swatches = input<readonly (string | ColorSwatch)[] | undefined>(undefined)
  readonly labels = input<Partial<ColorPickerLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  /** Emits `#rrggbb`, `#rrggbbaa` when `alpha` is on, or an empty string. */
  readonly valueChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-color-picker-${++nextColorPickerId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: ColorPickerState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: ColorPickerOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      alpha: this.alpha(),
      swatches: this.swatches(),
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
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new ColorPickerState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncColorPicker(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectColorPicker(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
