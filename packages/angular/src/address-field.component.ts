import '@umstack/core/css/address-field'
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
import { AddressFieldState, cls, connectAddressField, syncAddressField } from '@umstack/core'
import type { AddressFieldLabels, AddressFieldOptions, AddressValue, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { AddressFieldLabels, AddressValue }

let nextAddressFieldId = 0

@Component({
  selector: 'um-address-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('address-field', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="address-field-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="address-field-description">{{ description() }}</p>
      }
      <div class="address-field-grid">
        @for (part of view().parts; track part.key) {
          <div class="address-field-part">
            <label [for]="part.id" class="address-field-part-label">{{ part.label }}</label>
            <input
              [id]="part.id"
              type="text"
              [attr.inputmode]="part.inputMode"
              [attr.name]="part.name"
              class="address-field-input"
              [attr.data-address-part]="part.key"
              [attr.autocomplete]="part.autocomplete"
              [value]="part.value"
              [disabled]="disabled() ?? false"
              [readOnly]="readOnly() ?? false"
              [required]="view().behavior === 'native' && part.required"
              [attr.aria-required]="view().behavior === 'aria' && part.required ? 'true' : null"
              [attr.aria-invalid]="part.invalid ? 'true' : null"
              [attr.aria-describedby]="part.describedBy ?? null"
            />
          </div>
        }
      </div>
      <p [id]="id + '-error'" class="address-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
    </fieldset>
  `,
})
export class UmAddressField {
  readonly value = input<Partial<AddressValue> | undefined>(undefined)
  readonly defaultValue = input<Partial<AddressValue> | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly autocompleteSection = input<string | undefined>(undefined)
  readonly postcodePattern = input<RegExp | string | undefined>(undefined)
  readonly labels = input<Partial<AddressFieldLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<AddressValue>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-address-field-${++nextAddressFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: AddressFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: AddressFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      name: this.name(),
      autocompleteSection: this.autocompleteSection(),
      postcodePattern: this.postcodePattern(),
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
    this.state ??= new AddressFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncAddressField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectAddressField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
