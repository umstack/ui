import { countryPickerConfig } from '@umstack/core'
import type { CountryPickerOptions } from '@umstack/core'
import { UmCatalogPickerBase } from './catalog-picker-base.js'
import '@umstack/core/css/country-picker'

export type { CountryPickerLabels, CountryPickerOptions } from '@umstack/core'

/** Searchable ISO 3166-1 country picker custom element. Fires `um-value-change` and `um-open-change`. */
export class UmCountryPicker extends UmCatalogPickerBase<CountryPickerOptions> {
  static observedAttributes = [...UmCatalogPickerBase.baseAttributes, 'countries', 'show-flags', 'show-code']

  protected readonly pickerConfig = countryPickerConfig

  get countries(): readonly string[] | undefined { return this.parseListAttr('countries') }
  set countries(next: readonly string[] | undefined) { this.setListProp('countries', next) }

  override connectedCallback(): void {
    this.upgradeProps(['countries'])
    super.connectedCallback()
  }

  protected buildDomainOptions(): Partial<CountryPickerOptions> {
    return {
      countries: this.countries,
      preferred: this.preferred,
      showFlags: this.getAttribute('show-flags') !== 'false',
      showCode: this.getAttribute('show-code') !== 'false',
    }
  }
}
