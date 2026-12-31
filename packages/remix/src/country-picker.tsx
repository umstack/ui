import type { Handle } from '@remix-run/component'
import { countryPickerConfig } from '@umstack/core'
import type { CountryPickerOptions } from '@umstack/core'
import { catalogPickerRender } from './catalog-picker-field.js'
import type { CatalogPickerRemixBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/country-picker'

export type { CountryPickerItem, CountryPickerLabels } from '@umstack/core'

export interface CountryPickerProps
  extends CatalogPickerRemixBaseProps, Omit<CountryPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function CountryPicker(handle: Handle<CountryPickerProps>) {
  return catalogPickerRender(handle, countryPickerConfig)
}
