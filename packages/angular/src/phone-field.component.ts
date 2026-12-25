import '@umstack/core/css/phone-field'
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
import { cls, connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type {
  InputVariant,
  PhoneFieldLabels,
  PhoneFieldOptions,
  Radius,
  Size,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { PhoneFieldLabels }

let nextPhoneFieldId = 0

@Component({
  selector: 'um-phone-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('phone-field', class())"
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
        <label [id]="id + '-label'" [for]="id + '-input'" class="phone-field-label">{{ label() }}</label>
      }
      <div class="phone-field-control">
        <button
          type="button"
          class="phone-field-country"
          [attr.aria-label]="view().countryLabel"
          aria-haspopup="dialog"
          [attr.aria-expanded]="view().open"
          [attr.aria-controls]="id + '-popup'"
          [disabled]="view().locked"
        >
          <span dir="ltr">{{ view().countryText }}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div [id]="id + '-popup'" class="phone-field-popup" popover="manual" role="dialog" [attr.dir]="i18n().hasProvider ? i18n().direction : null" [attr.aria-label]="view().labels.country">
          <input
            type="text"
            class="phone-field-search"
            role="combobox"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            enterkeyhint="go"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            [attr.aria-expanded]="view().entries.length > 0"
            [attr.aria-controls]="id + '-list'"
            [attr.aria-activedescendant]="view().activeId ?? null"
            [attr.aria-label]="view().labels.search"
            [attr.placeholder]="view().labels.search"
          />
          <div [id]="id + '-list'" class="phone-field-list" role="listbox" [attr.aria-label]="view().labels.country" [hidden]="!view().entries.length">
            @for (entry of view().entries; track entry.code) {
              <div
                [id]="entry.id"
                class="phone-field-option"
                role="option"
                [attr.aria-selected]="entry.selected"
                [attr.data-country]="entry.code"
                [attr.data-active]="entry.active ? 'true' : null"
              >
                <span class="phone-field-option-name">{{ entry.name }}</span>
                <span class="phone-field-option-code" dir="ltr">{{ entry.callingCode }}</span>
              </div>
            }
          </div>
          <p class="phone-field-empty" aria-hidden="true" [hidden]="view().entries.length > 0">{{ view().labels.empty }}</p>
        </div>
        <input
          type="tel"
          [id]="id + '-input'"
          class="phone-field-input"
          dir="ltr"
          [attr.autocomplete]="autoComplete() ?? 'tel'"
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
      <input
        type="hidden"
        class="phone-field-value"
        [attr.name]="name() ?? null"
        [value]="view().value"
        [disabled]="disabled() ?? false"
      />
      @if (description()) {
        <p [id]="id + '-description'" class="phone-field-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="phone-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="phone-field-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmPhoneField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly defaultCountry = input<string | undefined>(undefined)
  readonly countries = input<readonly string[] | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly validate = input<PhoneFieldOptions['validate']>(undefined)
  readonly labels = input<Partial<PhoneFieldLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  /** Defaults to `tel`, a full international number. */
  readonly autoComplete = input<string | undefined>(undefined)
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

  /** Emits the international number typed so far, such as `+380671234567`, or an empty string. */
  readonly valueChange = output<string>()
  /** Emits the ISO region code after the user picks a country or types a number from another one. */
  readonly countryChange = output<string | undefined>()

  protected readonly cls = cls
  protected readonly id = `um-phone-field-${++nextPhoneFieldId}`
  protected readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: PhoneFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: PhoneFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      defaultCountry: this.defaultCountry(),
      countries: this.countries(),
      locale: this.locale() ?? this.i18n().locale,
      i18n: this.i18n(),
      validate: this.validate(),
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
    this.state ??= new PhoneFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.view()
      syncPhoneField(this.rootEl().nativeElement, this.state!)
    })
    afterNextRender(() => {
      destroyRef.onDestroy(connectPhoneField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onCountryChange: country => this.countryChange.emit(country),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
