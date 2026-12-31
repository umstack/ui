import { languagePickerConfig } from '@umstack/core'
import type { LanguagePickerOptions } from '@umstack/core'
import { UmCatalogPickerBase } from './catalog-picker-base.js'
import '@umstack/core/css/language-picker'

export type { LanguagePickerLabels, LanguagePickerOptions } from '@umstack/core'

/** Searchable BCP-47 language picker custom element with native autonyms. Fires `um-value-change` and `um-open-change`. */
export class UmLanguagePicker extends UmCatalogPickerBase<LanguagePickerOptions> {
  static observedAttributes = [...UmCatalogPickerBase.baseAttributes, 'languages', 'show-native-name', 'show-code']

  protected readonly pickerConfig = languagePickerConfig

  get languages(): readonly string[] | undefined { return this.parseListAttr('languages') }
  set languages(next: readonly string[] | undefined) { this.setListProp('languages', next) }

  override connectedCallback(): void {
    this.upgradeProps(['languages'])
    super.connectedCallback()
  }

  protected buildDomainOptions(): Partial<LanguagePickerOptions> {
    return {
      languages: this.languages,
      preferred: this.preferred,
      showNativeName: this.getAttribute('show-native-name') !== 'false',
      showCode: this.getAttribute('show-code') !== 'false',
    }
  }
}
