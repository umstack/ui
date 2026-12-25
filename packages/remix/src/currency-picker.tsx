import type { Handle } from '@remix-run/component'
import { currencyPickerConfig } from '@umstack/core'
import type { CurrencyPickerOptions } from '@umstack/core'
import { catalogPickerRender } from './catalog-picker-field.js'
import type { CatalogPickerRemixBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/currency-picker'

export type { CurrencyPickerItem, CurrencyPickerLabels } from '@umstack/core'

export interface CurrencyPickerProps
  extends CatalogPickerRemixBaseProps, Omit<CurrencyPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function CurrencyPicker(handle: Handle<CurrencyPickerProps>) {
  return catalogPickerRender(handle, currencyPickerConfig)
}
