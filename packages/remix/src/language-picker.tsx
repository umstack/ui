import type { Handle } from '@remix-run/component'
import { languagePickerConfig } from '@umstack/core'
import type { LanguagePickerOptions } from '@umstack/core'
import { catalogPickerRender } from './catalog-picker-field.js'
import type { CatalogPickerRemixBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/language-picker'

export type { LanguagePickerItem, LanguagePickerLabels } from '@umstack/core'

export interface LanguagePickerProps
  extends CatalogPickerRemixBaseProps, Omit<LanguagePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function LanguagePicker(handle: Handle<LanguagePickerProps>) {
  return catalogPickerRender(handle, languagePickerConfig)
}
