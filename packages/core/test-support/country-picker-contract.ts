import type { CountryPickerOptions } from '../src/country-picker.js'
import { runCatalogPickerContract } from './catalog-picker-contract.js'
import type { CatalogPickerContractProps, CatalogPickerMount } from './catalog-picker-contract.js'

export type CountryPickerContractProps = CatalogPickerContractProps<CountryPickerOptions>
export type CountryPickerMount = CatalogPickerMount<CountryPickerOptions>

export function countryPickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: CountryPickerContractProps) => CountryPickerMount | Promise<CountryPickerMount>,
  options: { controlled?: boolean } = {},
): void {
  runCatalogPickerContract(adapter, {
    componentName: 'CountryPicker',
    initialValue: 'PL',
    pickValue: 'UA',
    searchQuery: 'ukraine',
    expectedLabelFragment: 'Ukraine',
    extraProps: { countries: ['UA', 'PL', 'DE', 'GB', 'US'], locale: 'en' },
    unlisted: ['AN', 'AN'],
    wrongLayoutQuery: 'глкфшту',
    controlled: options.controlled,
  }, mount)
}
