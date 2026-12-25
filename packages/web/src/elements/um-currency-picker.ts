import { currencyPickerConfig } from '@umstack/core'
import type { CurrencyPickerOptions } from '@umstack/core'
import { UmCatalogPickerBase } from './catalog-picker-base.js'
import '@umstack/core/css/currency-picker'

export type { CurrencyPickerLabels, CurrencyPickerOptions } from '@umstack/core'

/** Searchable ISO 4217 currency picker custom element. Fires `um-value-change` and `um-open-change`. */
export class UmCurrencyPicker extends UmCatalogPickerBase<CurrencyPickerOptions> {
  static observedAttributes = [...UmCatalogPickerBase.baseAttributes, 'currencies', 'show-symbol', 'show-code']

  protected readonly pickerConfig = currencyPickerConfig

  get currencies(): readonly string[] | undefined { return this.parseListAttr('currencies') }
  set currencies(next: readonly string[] | undefined) { this.setListProp('currencies', next) }

  override connectedCallback(): void {
    this.upgradeProps(['currencies'])
    super.connectedCallback()
  }

  protected buildDomainOptions(): Partial<CurrencyPickerOptions> {
    return {
      currencies: this.currencies,
      preferred: this.preferred,
      showSymbol: this.getAttribute('show-symbol') !== 'false',
      showCode: this.getAttribute('show-code') !== 'false',
    }
  }
}
