import type { CurrencyPickerOptions } from '../src/currency-picker.js'
import { runCatalogPickerContract } from './catalog-picker-contract.js'
import type { CatalogPickerContractProps, CatalogPickerMount } from './catalog-picker-contract.js'

export type CurrencyPickerContractProps = CatalogPickerContractProps<CurrencyPickerOptions>
export type CurrencyPickerMount = CatalogPickerMount<CurrencyPickerOptions>

export function currencyPickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: CurrencyPickerContractProps) => CurrencyPickerMount | Promise<CurrencyPickerMount>,
  options: { controlled?: boolean } = {},
): void {
  runCatalogPickerContract(adapter, {
    componentName: 'CurrencyPicker',
    initialValue: 'USD',
    pickValue: 'UAH',
    searchQuery: 'грн',
    expectedLabelFragment: 'Hryvnia',
    extraProps: { currencies: ['UAH', 'USD', 'EUR', 'GBP', 'PLN'], locale: 'en' },
    unlisted: ['HRK', 'Croatian'],
    wrongLayoutQuery: 'uhy',
    controlled: options.controlled,
  }, mount)
}
