import '@umstack/core/css/country-picker'
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { countryPickerConfig } from '@umstack/core'
import type { CountryPickerLabels, CountryPickerOptions, InputVariant, Radius, Size, ValidationBehavior } from '@umstack/core'
import { UmCatalogPickerInternal } from './catalog-picker-internal.js'
import { injectI18n } from './i18n.js'

export type { CountryPickerItem, CountryPickerLabels } from '@umstack/core'

@Component({
  selector: 'um-country-picker',
  standalone: true,
  imports: [UmCatalogPickerInternal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <um-catalog-picker-internal
      [config]="config"
      [options]="options()"
      [variant]="variant()"
      [size]="size()"
      [radius]="radius()"
      [fullWidth]="fullWidth()"
      [name]="name()"
      [class]="class()"
      (valueChange)="valueChange.emit($event)"
      (openChange)="openChange.emit($event)"
    />
  `,
})
export class UmCountryPicker {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly countries = input<readonly string[] | undefined>(undefined)
  readonly preferred = input<readonly string[] | undefined>(undefined)
  readonly showFlags = input<boolean | undefined>(undefined)
  readonly showCode = input<boolean | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<Partial<CountryPickerLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly openChange = output<boolean>()

  private readonly i18n = injectI18n()
  protected readonly config = countryPickerConfig
  protected readonly options = computed<CountryPickerOptions>(() => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    countries: this.countries(),
    preferred: this.preferred(),
    showFlags: this.showFlags(),
    showCode: this.showCode(),
    locale: this.locale(),
    clearable: this.clearable(),
    required: this.required(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    label: this.label(),
    placeholder: this.placeholder(),
    description: this.description(),
    errorMessage: this.errorMessage(),
    validationBehavior: this.validationBehavior(),
    labels: this.labels(),
    i18n: this.i18n(),
    ariaLabel: this.ariaLabel(),
    ariaLabelledby: this.ariaLabelledby(),
    ariaDescribedby: this.ariaDescribedby(),
  }))
}
