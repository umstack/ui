import type { LanguagePickerOptions } from '../src/language-picker.js'
import { runCatalogPickerContract } from './catalog-picker-contract.js'
import type { CatalogPickerContractProps, CatalogPickerMount } from './catalog-picker-contract.js'

export type LanguagePickerContractProps = CatalogPickerContractProps<LanguagePickerOptions>
export type LanguagePickerMount = CatalogPickerMount<LanguagePickerOptions>

export function languagePickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: LanguagePickerContractProps) => LanguagePickerMount | Promise<LanguagePickerMount>,
  options: { controlled?: boolean } = {},
): void {
  runCatalogPickerContract(adapter, {
    componentName: 'LanguagePicker',
    initialValue: 'en',
    pickValue: 'uk',
    searchQuery: 'українська',
    expectedLabelFragment: 'Ukrainian',
    extraProps: { languages: ['uk', 'en', 'pl', 'de', 'ar'], locale: 'en' },
    unlisted: ['sv', 'Swedish'],
    wrongLayoutQuery: 'erhf]ycmrf',
    controlled: options.controlled,
  }, mount)
}
